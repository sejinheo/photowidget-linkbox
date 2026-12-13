// 링크 저장소: 브라우저 IndexedDB(idb)에 저장한다. 서버·로그인 없음.
// 화면은 이 파일을 직접 쓰지 않고 useLinks 훅으로만 접근한다.
import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { friendNames } from '../lib/friends'
import { dedupKey, linkIdentity } from '../lib/links'
import {
  BACKUP_APP,
  BACKUP_VERSION,
  type AddManyResult,
  type AddResult,
  type BackupFile,
  type ImportResult,
  type LinkItem,
  type LinkPatch,
  type LinkSource,
  type NewLinkInput,
  type SkippedItem,
} from '../lib/types'

export const DEFAULT_DB_NAME = 'photowidget-linkbox'
const STORE = 'links'
const KEY_INDEX = 'by-key'

interface LinkDB extends DBSchema {
  links: {
    key: string
    value: LinkItem
    indexes: { 'by-key': string }
  }
}

export interface LinkStoreOptions {
  dbName?: string
  /** 테스트에서 시각을 고정할 때 쓴다 */
  now?: () => number
  /** 테스트에서 아이디를 고정할 때 쓴다 */
  newId?: () => string
}

type Draft = Omit<LinkItem, 'id' | 'createdAt' | 'updatedAt'> & {
  createdAt?: number
  updatedAt?: number
}

const SOURCES: ReadonlySet<string> = new Set<LinkSource>(['share', 'manual', 'import'])

function defaultNewId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

function clean(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** 입력을 저장할 모양으로 바꾼다. 주소가 비어 있으면 null. */
function toDraft(input: NewLinkInput): Draft | null {
  if (!isRecord(input) || typeof input.url !== 'string') return null
  const url = input.url.trim()
  if (url === '') return null
  return {
    url,
    key: dedupKey(url),
    ...linkIdentity(url),
    friend: clean(input.friend),
    memo: clean(input.memo),
    rawText: typeof input.rawText === 'string' ? input.rawText : '',
    source: SOURCES.has(input.source) ? input.source : 'manual',
    createdAt: input.createdAt,
    updatedAt: input.updatedAt,
  }
}

/** 백업 파일 안의 항목 하나를 검사한다. 쓸 수 없으면 건너뛰는 이유를 돌려준다. */
function entryToInput(entry: unknown): NewLinkInput | SkippedItem['reason'] {
  if (!isRecord(entry)) return 'notObject'
  if (typeof entry.url !== 'string' || entry.url.trim() === '') return 'missingUrl'
  for (const field of ['friend', 'memo', 'rawText'] as const) {
    if (entry[field] !== undefined && typeof entry[field] !== 'string') return 'badField'
  }
  for (const field of ['createdAt', 'updatedAt'] as const) {
    const value = entry[field]
    if (value !== undefined && (typeof value !== 'number' || !Number.isFinite(value))) {
      return 'badField'
    }
  }
  return {
    url: entry.url,
    friend: entry.friend as string | undefined,
    memo: entry.memo as string | undefined,
    rawText: entry.rawText as string | undefined,
    createdAt: entry.createdAt as number | undefined,
    updatedAt: entry.updatedAt as number | undefined,
    source: 'import',
  }
}

export function createLinkStore(options: LinkStoreOptions = {}) {
  const dbName = options.dbName ?? DEFAULT_DB_NAME
  const now = options.now ?? Date.now
  const newId = options.newId ?? defaultNewId

  let dbPromise: Promise<IDBPDatabase<LinkDB>> | null = null

  // 열기에 실패하면 실패한 결과를 붙들고 있지 않는다. 막힘이 풀리면 다음 호출에서 다시 열린다.
  function getDb(): Promise<IDBPDatabase<LinkDB>> {
    if (dbPromise === null) {
      const opening = openDB<LinkDB>(dbName, 1, {
        upgrade(db) {
          const store = db.createObjectStore(STORE, { keyPath: 'id' })
          store.createIndex(KEY_INDEX, 'key', { unique: true })
        },
        terminated() {
          dbPromise = null
        },
      })
      dbPromise = opening
      opening.catch(() => {
        if (dbPromise === opening) dbPromise = null
      })
    }
    return dbPromise
  }

  function sortNewestFirst(items: LinkItem[]): LinkItem[] {
    return [...items].sort(
      (a, b) =>
        b.createdAt - a.createdAt || b.updatedAt - a.updatedAt || a.id.localeCompare(b.id),
    )
  }

  /** 한 번의 트랜잭션 안에서 차례로 넣는다. 같은 호출 안의 중복도 걸러진다. */
  async function insertAll(drafts: Array<Draft | null>): Promise<AddResult[]> {
    const db = await getDb()
    const tx = db.transaction(STORE, 'readwrite')
    const store = tx.objectStore(STORE)
    const byKey = store.index(KEY_INDEX)
    const results: AddResult[] = []
    try {
      for (const draft of drafts) {
        if (draft === null) {
          results.push({ status: 'invalid' })
          continue
        }
        const existing = await byKey.get(draft.key)
        if (existing) {
          results.push({ status: 'duplicate', item: existing })
          continue
        }
        const createdAt = draft.createdAt ?? draft.updatedAt ?? now()
        const item: LinkItem = {
          ...draft,
          id: newId(),
          createdAt,
          updatedAt: draft.updatedAt ?? createdAt,
        }
        await store.add(item)
        results.push({ status: 'added', item })
      }
      await tx.done
      return results
    } catch (error) {
      try {
        tx.abort()
      } catch {
        // 이미 끝난 트랜잭션이면 무시
      }
      await tx.done.catch(() => undefined)
      throw error
    }
  }

  function countResults(results: AddResult[]): AddManyResult {
    return {
      results,
      addedCount: results.filter((r) => r.status === 'added').length,
      duplicateCount: results.filter((r) => r.status === 'duplicate').length,
      invalidCount: results.filter((r) => r.status === 'invalid').length,
    }
  }

  async function listLinks(): Promise<LinkItem[]> {
    const db = await getDb()
    return sortNewestFirst(await db.getAll(STORE))
  }

  return {
    listLinks,

    async listFriends(): Promise<string[]> {
      return friendNames(await listLinks())
    },

    /** 같은 링크가 이미 있으면 새로 만들지 않고 status 'duplicate'와 기존 항목을 돌려준다. */
    async addLink(input: NewLinkInput): Promise<AddResult> {
      const [result] = await insertAll([toDraft(input)])
      return result
    },

    /** 여러 개를 한 번에 추가한다. 새로 저장된 개수와 이미 있던 개수를 나눠서 돌려준다. */
    async addLinks(inputs: NewLinkInput[]): Promise<AddManyResult> {
      if (inputs.length === 0) return countResults([])
      return countResults(await insertAll(inputs.map(toDraft)))
    },

    /** 친구·메모만 고칠 수 있다. 없는 항목이면 null. */
    async updateLink(id: string, patch: LinkPatch): Promise<LinkItem | null> {
      const db = await getDb()
      const tx = db.transaction(STORE, 'readwrite')
      try {
        const existing = await tx.store.get(id)
        if (!existing) {
          await tx.done
          return null
        }
        const updated: LinkItem = {
          ...existing,
          friend: patch.friend === undefined ? existing.friend : clean(patch.friend),
          memo: patch.memo === undefined ? existing.memo : clean(patch.memo),
          updatedAt: now(),
        }
        await tx.store.put(updated)
        await tx.done
        return updated
      } catch (error) {
        try {
          tx.abort()
        } catch {
          // 이미 끝난 트랜잭션이면 무시
        }
        await tx.done.catch(() => undefined)
        throw error
      }
    },

    /** 지웠으면 true, 없는 항목이면 false. */
    async deleteLink(id: string): Promise<boolean> {
      const db = await getDb()
      const tx = db.transaction(STORE, 'readwrite')
      try {
        const existing = await tx.store.get(id)
        if (existing) await tx.store.delete(id)
        await tx.done
        return existing !== undefined
      } catch (error) {
        try {
          tx.abort()
        } catch {
          // 이미 끝난 트랜잭션이면 무시
        }
        await tx.done.catch(() => undefined)
        throw error
      }
    },

    async clearLinks(): Promise<void> {
      const db = await getDb()
      await db.clear(STORE)
    },

    async exportBackup(): Promise<BackupFile> {
      return {
        app: BACKUP_APP,
        version: BACKUP_VERSION,
        exportedAt: new Date(now()).toISOString(),
        items: await listLinks(),
      }
    },

    /**
     * 백업 파일 글자를 불러온다. 이상한 파일이어도 던지지 않고 결과로 알려준다.
     * - 읽을 수 없는 글자 → { ok: false, reason: 'unreadable' }
     * - 백업 파일 모양이 아님 → { ok: false, reason: 'wrongFormat' }
     * - 쓸 수 없는 항목은 건너뛰고 몇 번째가 왜 건너뛰어졌는지 돌려준다.
     * - 키가 같은 항목은 기존 것을 그대로 두고 중복으로 센다(합치기).
     * 저장소 자체의 오류(저장 공간 막힘 등)만 던진다.
     */
    async importBackup(text: string): Promise<ImportResult> {
      if (typeof text !== 'string') return { ok: false, reason: 'unreadable' }
      let parsed: unknown
      try {
        parsed = JSON.parse(text)
      } catch {
        return { ok: false, reason: 'unreadable' }
      }
      if (!isRecord(parsed) || parsed.app !== BACKUP_APP || !Array.isArray(parsed.items)) {
        return { ok: false, reason: 'wrongFormat' }
      }

      const skipped: SkippedItem[] = []
      const drafts: Draft[] = []
      parsed.items.forEach((entry: unknown, index: number) => {
        const checked = entryToInput(entry)
        if (typeof checked === 'string') {
          skipped.push({ index, reason: checked })
          return
        }
        const draft = toDraft(checked)
        if (draft === null) skipped.push({ index, reason: 'missingUrl' })
        else drafts.push(draft)
      })

      const { addedCount, duplicateCount } = countResults(
        drafts.length === 0 ? [] : await insertAll(drafts),
      )
      return { ok: true, addedCount, duplicateCount, skippedCount: skipped.length, skipped }
    },
  }
}

export type LinkStore = ReturnType<typeof createLinkStore>

let defaultStore: LinkStore | null = null

/** 앱 전체가 함께 쓰는 저장소 */
export function getDefaultLinkStore(): LinkStore {
  if (defaultStore === null) defaultStore = createLinkStore()
  return defaultStore
}
