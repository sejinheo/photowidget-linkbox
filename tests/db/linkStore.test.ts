import { afterEach, describe, expect, it, vi } from 'vitest'
import { createLinkStore } from '../../src/db/linkStore'

// 모든 이름은 가짜다(하늘, 보리, 도토리).
let dbCount = 0

function makeStore() {
  dbCount += 1
  let clock = 1_700_000_000_000
  let idCount = 0
  return createLinkStore({
    dbName: `linkbox-test-${dbCount}`,
    now: () => (clock += 1000),
    newId: () => `id-${(idCount += 1)}`,
  })
}

const link = (type: string, contentId: number | string) =>
  `https://photowidget.net/open/preview/?type=${type}&contentId=${contentId}`

const THEME_870 = link('theme', 870)
const WALL_535 = link('wallpaper', 535)

afterEach(() => {
  vi.restoreAllMocks()
})

describe('addLink', () => {
  it('항목을 저장하고 모든 필드를 채운다', async () => {
    const store = makeStore()
    const result = await store.addLink({
      url: THEME_870,
      friend: '하늘',
      memo: '봄 느낌 꾸미기',
      rawText: `하늘이 보냈어요 ${THEME_870}`,
      source: 'share',
    })
    expect(result.status).toBe('added')
    if (result.status !== 'added') return
    expect(result.item).toEqual({
      id: 'id-1',
      url: THEME_870,
      key: 'theme:870',
      type: 'theme',
      contentId: '870',
      friend: '하늘',
      memo: '봄 느낌 꾸미기',
      rawText: `하늘이 보냈어요 ${THEME_870}`,
      source: 'share',
      createdAt: result.item.createdAt,
      updatedAt: result.item.createdAt,
    })
    expect(await store.listLinks()).toEqual([result.item])
  })

  it('친구·메모의 앞뒤 공백은 지우고, 안 적으면 빈 글자로 둔다', async () => {
    const store = makeStore()
    const a = await store.addLink({ url: THEME_870, friend: '  보리 ', memo: ' 메모 ', source: 'manual' })
    const b = await store.addLink({ url: WALL_535, source: 'manual' })
    if (a.status !== 'added' || b.status !== 'added') throw new Error('저장 실패')
    expect(a.item.friend).toBe('보리')
    expect(a.item.memo).toBe('메모')
    expect(b.item.friend).toBe('')
    expect(b.item.memo).toBe('')
    expect(b.item.rawText).toBe('')
  })

  it('같은 링크를 다시 추가하면 새로 만들지 않고 "이미 있음"과 기존 항목을 돌려준다', async () => {
    const store = makeStore()
    const first = await store.addLink({ url: THEME_870, friend: '하늘', memo: '처음 메모', source: 'share' })
    const second = await store.addLink({ url: THEME_870, friend: '보리', memo: '다른 메모', source: 'share' })
    expect(first.status).toBe('added')
    expect(second.status).toBe('duplicate')
    if (first.status !== 'added' || second.status !== 'duplicate') return
    expect(second.item).toEqual(first.item)
    expect(await store.listLinks()).toHaveLength(1)
  })

  it('중복이어도 기존 친구·메모를 덮어쓰지 않는다', async () => {
    const store = makeStore()
    await store.addLink({ url: THEME_870, friend: '하늘', memo: '처음 메모', source: 'share' })
    await store.addLink({ url: THEME_870, friend: '보리', memo: '바뀌면 안 됨', source: 'share' })
    const [only] = await store.listLinks()
    expect(only.friend).toBe('하늘')
    expect(only.memo).toBe('처음 메모')
  })

  it('쿼리 순서·http/https가 달라도 같은 링크로 본다', async () => {
    const store = makeStore()
    await store.addLink({ url: THEME_870, source: 'share' })
    const swapped = await store.addLink({
      url: 'http://photowidget.net/open/preview/?contentId=870&type=theme',
      source: 'share',
    })
    expect(swapped.status).toBe('duplicate')
    expect(await store.listLinks()).toHaveLength(1)
  })

  it('contentId가 같아도 type이 다르면 다른 링크로 저장한다', async () => {
    const store = makeStore()
    await store.addLink({ url: link('theme', 535), source: 'share' })
    const other = await store.addLink({ url: link('wallpaper', 535), source: 'share' })
    expect(other.status).toBe('added')
    expect(await store.listLinks()).toHaveLength(2)
  })

  it('삭제한 뒤에는 같은 링크를 다시 저장할 수 있다', async () => {
    const store = makeStore()
    const first = await store.addLink({ url: THEME_870, source: 'share' })
    if (first.status !== 'added') throw new Error('저장 실패')
    await store.deleteLink(first.item.id)
    const again = await store.addLink({ url: THEME_870, source: 'share' })
    expect(again.status).toBe('added')
  })

  it('포토위젯 링크가 아니어도 글자 그대로 키로 삼아 저장하고 중복을 거른다', async () => {
    const store = makeStore()
    const a = await store.addLink({ url: 'https://example.com/a', source: 'manual' })
    const b = await store.addLink({ url: 'https://example.com/a', source: 'manual' })
    expect(a.status).toBe('added')
    expect(b.status).toBe('duplicate')
    if (a.status === 'added') {
      expect(a.item.key).toBe('https://example.com/a')
      expect(a.item.type).toBeUndefined()
      expect(a.item.contentId).toBeUndefined()
    }
  })

  it.each([['빈 글자', ''], ['공백뿐', '   \n '], ['띄어쓰기와 탭', ' \t ']])(
    '주소가 %s이면 저장하지 않고 invalid를 돌려준다',
    async (_name, url) => {
      const store = makeStore()
      const result = await store.addLink({ url, friend: '하늘', source: 'manual' })
      expect(result).toEqual({ status: 'invalid' })
      expect(await store.listLinks()).toEqual([])
    },
  )
})

describe('addLinks (한 번에 여러 개)', () => {
  it('새 링크 여러 개를 저장하고 개수를 알려준다', async () => {
    const store = makeStore()
    const result = await store.addLinks(
      [THEME_870, WALL_535, link('theme', 901)].map((url) => ({ url, friend: '하늘', source: 'share' as const })),
    )
    expect(result.addedCount).toBe(3)
    expect(result.duplicateCount).toBe(0)
    expect(result.invalidCount).toBe(0)
    expect(result.results.map((r) => r.status)).toEqual(['added', 'added', 'added'])
    expect(await store.listLinks()).toHaveLength(3)
  })

  it('이미 있던 링크와 새 링크가 섞이면 개수를 나눠서 알려준다', async () => {
    const store = makeStore()
    const existing = await store.addLink({ url: THEME_870, friend: '보리', memo: '먼저 저장', source: 'share' })
    const result = await store.addLinks([
      { url: THEME_870, source: 'share' },
      { url: WALL_535, source: 'share' },
      { url: link('theme', 901), source: 'share' },
    ])
    expect(result.addedCount).toBe(2)
    expect(result.duplicateCount).toBe(1)
    expect(result.results.map((r) => r.status)).toEqual(['duplicate', 'added', 'added'])
    const dup = result.results[0]
    if (dup.status !== 'duplicate' || existing.status !== 'added') throw new Error('예상과 다름')
    expect(dup.item).toEqual(existing.item)
    expect(dup.item.friend).toBe('보리')
    expect(await store.listLinks()).toHaveLength(3)
  })

  it('같은 호출 안에서 같은 링크가 두 번 와도 한 번만 저장한다', async () => {
    const store = makeStore()
    const result = await store.addLinks([
      { url: THEME_870, friend: '하늘', source: 'share' },
      { url: 'http://photowidget.net/open/preview/?contentId=870&type=theme', friend: '보리', source: 'share' },
      { url: WALL_535, source: 'share' },
    ])
    expect(result.addedCount).toBe(2)
    expect(result.duplicateCount).toBe(1)
    const [first, second] = result.results
    if (first.status !== 'added' || second.status !== 'duplicate') throw new Error('예상과 다름')
    expect(second.item).toEqual(first.item)
    expect(await store.listLinks()).toHaveLength(2)
  })

  it('잘못된 입력(빈 주소)은 따로 세고 나머지는 저장한다', async () => {
    const store = makeStore()
    const result = await store.addLinks([
      { url: '', source: 'share' },
      { url: THEME_870, source: 'share' },
      { url: '   ', source: 'share' },
    ])
    expect(result.addedCount).toBe(1)
    expect(result.duplicateCount).toBe(0)
    expect(result.invalidCount).toBe(2)
    expect(result.results.map((r) => r.status)).toEqual(['invalid', 'added', 'invalid'])
    expect(await store.listLinks()).toHaveLength(1)
  })

  it('빈 배열이면 아무것도 하지 않고 0을 돌려준다', async () => {
    const store = makeStore()
    expect(await store.addLinks([])).toEqual({
      results: [],
      addedCount: 0,
      duplicateCount: 0,
      invalidCount: 0,
    })
    expect(await store.listLinks()).toEqual([])
  })
})

describe('listLinks / listFriends', () => {
  it('저장소가 비어 있으면 빈 배열', async () => {
    const store = makeStore()
    expect(await store.listLinks()).toEqual([])
    expect(await store.listFriends()).toEqual([])
  })

  it('최근에 저장한 것이 먼저 온다', async () => {
    const store = makeStore()
    await store.addLink({ url: link('theme', 1), source: 'share' })
    await store.addLink({ url: link('theme', 2), source: 'share' })
    await store.addLink({ url: link('theme', 3), source: 'share' })
    const ids = (await store.listLinks()).map((item) => item.contentId)
    expect(ids).toEqual(['3', '2', '1'])
  })

  it('친구 목록은 중복 없이 가나다순이고 빈 이름은 뺀다', async () => {
    const store = makeStore()
    await store.addLink({ url: link('theme', 1), friend: '하늘', source: 'share' })
    await store.addLink({ url: link('theme', 2), friend: '도토리', source: 'share' })
    await store.addLink({ url: link('theme', 3), friend: '하늘', source: 'share' })
    await store.addLink({ url: link('theme', 4), friend: '', source: 'share' })
    await store.addLink({ url: link('theme', 5), friend: '보리', source: 'share' })
    expect(await store.listFriends()).toEqual(['도토리', '보리', '하늘'])
  })
})

describe('updateLink', () => {
  it('친구와 메모를 고치고 수정 시각만 바꾼다', async () => {
    const store = makeStore()
    const added = await store.addLink({ url: THEME_870, friend: '하늘', memo: '옛 메모', source: 'share' })
    if (added.status !== 'added') throw new Error('저장 실패')
    const updated = await store.updateLink(added.item.id, { friend: ' 보리 ', memo: '새 메모' })
    expect(updated).not.toBeNull()
    expect(updated).toMatchObject({
      id: added.item.id,
      url: THEME_870,
      key: 'theme:870',
      friend: '보리',
      memo: '새 메모',
      createdAt: added.item.createdAt,
    })
    expect(updated!.updatedAt).toBeGreaterThan(added.item.updatedAt)
    expect(await store.listLinks()).toEqual([updated])
  })

  it('고치지 않은 칸은 그대로 둔다', async () => {
    const store = makeStore()
    const added = await store.addLink({ url: THEME_870, friend: '하늘', memo: '메모', source: 'share' })
    if (added.status !== 'added') throw new Error('저장 실패')
    const onlyMemo = await store.updateLink(added.item.id, { memo: '' })
    expect(onlyMemo).toMatchObject({ friend: '하늘', memo: '' })
  })

  it('없는 항목이면 null을 돌려주고 아무것도 바꾸지 않는다', async () => {
    const store = makeStore()
    await store.addLink({ url: THEME_870, source: 'share' })
    const before = await store.listLinks()
    expect(await store.updateLink('없는-아이디', { friend: '하늘' })).toBeNull()
    expect(await store.listLinks()).toEqual(before)
  })

  it('고친 친구 이름이 친구 목록에 반영된다', async () => {
    const store = makeStore()
    const added = await store.addLink({ url: THEME_870, friend: '하늘', source: 'share' })
    if (added.status !== 'added') throw new Error('저장 실패')
    await store.updateLink(added.item.id, { friend: '보리' })
    expect(await store.listFriends()).toEqual(['보리'])
  })
})

describe('deleteLink / clearLinks', () => {
  it('항목 하나를 지운다', async () => {
    const store = makeStore()
    const a = await store.addLink({ url: THEME_870, source: 'share' })
    await store.addLink({ url: WALL_535, source: 'share' })
    if (a.status !== 'added') throw new Error('저장 실패')
    expect(await store.deleteLink(a.item.id)).toBe(true)
    const left = await store.listLinks()
    expect(left).toHaveLength(1)
    expect(left[0].contentId).toBe('535')
  })

  it('없는 항목을 지우면 false', async () => {
    const store = makeStore()
    expect(await store.deleteLink('없는-아이디')).toBe(false)
  })

  it('전체 삭제', async () => {
    const store = makeStore()
    await store.addLinks([
      { url: THEME_870, source: 'share' },
      { url: WALL_535, source: 'share' },
    ])
    await store.clearLinks()
    expect(await store.listLinks()).toEqual([])
  })

  it('비어 있을 때 전체 삭제를 해도 오류가 없다', async () => {
    const store = makeStore()
    await expect(store.clearLinks()).resolves.toBeUndefined()
  })
})

describe('exportBackup', () => {
  it('앱 이름, 형식 번호, 저장 시각, 항목 전체를 담는다', async () => {
    const store = makeStore()
    await store.addLink({ url: THEME_870, friend: '하늘', memo: '메모', source: 'share' })
    const backup = await store.exportBackup()
    expect(backup.app).toBe('photowidget-linkbox')
    expect(backup.version).toBe(1)
    expect(Number.isNaN(Date.parse(backup.exportedAt))).toBe(false)
    expect(backup.items).toEqual(await store.listLinks())
  })

  it('비어 있어도 내보낼 수 있다', async () => {
    const store = makeStore()
    const backup = await store.exportBackup()
    expect(backup.items).toEqual([])
  })

  it('글자(JSON)로 바꿨다가 되돌려도 같다', async () => {
    const store = makeStore()
    await store.addLink({ url: THEME_870, friend: '하늘', source: 'share' })
    const backup = await store.exportBackup()
    expect(JSON.parse(JSON.stringify(backup))).toEqual(backup)
  })
})

describe('importBackup', () => {
  const backupText = (items: unknown, extra: Record<string, unknown> = {}) =>
    JSON.stringify({ app: 'photowidget-linkbox', version: 1, exportedAt: '2026-12-13T00:00:00.000Z', items, ...extra })

  async function filledStore() {
    const store = makeStore()
    await store.addLink({ url: THEME_870, friend: '하늘', memo: '봄 느낌', rawText: '원문 1', source: 'share' })
    await store.addLink({ url: WALL_535, friend: '보리', memo: '', rawText: '원문 2', source: 'manual' })
    await store.addLink({ url: link('theme', 901), friend: '도토리', memo: '귀여움', rawText: '', source: 'share' })
    return store
  }

  it('내보낸 파일을 새 저장소에 불러오면 되살아난다(왕복)', async () => {
    const from = await filledStore()
    const text = JSON.stringify(await from.exportBackup())
    const to = makeStore()
    const result = await to.importBackup(text)
    expect(result).toEqual({ ok: true, addedCount: 3, duplicateCount: 0, skippedCount: 0, skipped: [] })
    const original = await from.listLinks()
    const restored = await to.listLinks()
    expect(restored).toHaveLength(3)
    for (const item of original) {
      const same = restored.find((r) => r.key === item.key)
      expect(same).toMatchObject({
        url: item.url,
        type: item.type,
        contentId: item.contentId,
        friend: item.friend,
        memo: item.memo,
        rawText: item.rawText,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        source: 'import',
      })
    }
  })

  it('같은 파일을 두 번 불러와도 중복 저장하지 않는다', async () => {
    const from = await filledStore()
    const text = JSON.stringify(await from.exportBackup())
    const to = makeStore()
    await to.importBackup(text)
    const second = await to.importBackup(text)
    expect(second).toEqual({ ok: true, addedCount: 0, duplicateCount: 3, skippedCount: 0, skipped: [] })
    expect(await to.listLinks()).toHaveLength(3)
  })

  it('이미 있는 항목은 그대로 두고, 없는 것만 합친다', async () => {
    const from = await filledStore()
    const text = JSON.stringify(await from.exportBackup())
    const to = makeStore()
    await to.addLink({ url: THEME_870, friend: '새 친구', memo: '지금 폰의 메모', source: 'manual' })
    const result = await to.importBackup(text)
    expect(result).toMatchObject({ ok: true, addedCount: 2, duplicateCount: 1 })
    const kept = (await to.listLinks()).find((item) => item.key === 'theme:870')
    expect(kept).toMatchObject({ friend: '새 친구', memo: '지금 폰의 메모', source: 'manual' })
  })

  it('파일 안에서 같은 링크가 여러 번 나와도 한 번만 저장한다', async () => {
    const store = makeStore()
    const text = backupText([
      { url: THEME_870, friend: '하늘' },
      { url: 'http://photowidget.net/open/preview/?contentId=870&type=theme', friend: '보리' },
      { url: WALL_535 },
    ])
    const result = await store.importBackup(text)
    expect(result).toMatchObject({ ok: true, addedCount: 2, duplicateCount: 1, skippedCount: 0 })
    expect(await store.listLinks()).toHaveLength(2)
  })

  it('파일에 적힌 key는 믿지 않고 주소로 다시 만든다', async () => {
    const store = makeStore()
    await store.importBackup(backupText([{ url: THEME_870, key: '엉뚱한-키', type: 'x', contentId: 'y' }]))
    const [item] = await store.listLinks()
    expect(item.key).toBe('theme:870')
    expect(item.type).toBe('theme')
    expect(item.contentId).toBe('870')
  })

  it('옛 파일처럼 선택 칸(친구, 메모, 시각)이 없어도 불러온다', async () => {
    const store = makeStore()
    const result = await store.importBackup(backupText([{ url: THEME_870 }]))
    expect(result).toMatchObject({ ok: true, addedCount: 1, skippedCount: 0 })
    const [item] = await store.listLinks()
    expect(item).toMatchObject({ friend: '', memo: '', rawText: '', source: 'import' })
    expect(item.createdAt).toBeGreaterThan(0)
    expect(item.updatedAt).toBe(item.createdAt)
  })

  it('항목이 하나도 없는 파일도 오류 없이 처리한다', async () => {
    const store = makeStore()
    expect(await store.importBackup(backupText([]))).toEqual({
      ok: true,
      addedCount: 0,
      duplicateCount: 0,
      skippedCount: 0,
      skipped: [],
    })
  })

  it('이상한 항목은 건너뛰고, 몇 번째가 왜 건너뛰어졌는지 알려준다', async () => {
    const store = makeStore()
    const items = [
      null, // 0
      5, // 1
      'text', // 2
      ['배열'], // 3
      {}, // 4: 주소 없음
      { url: 123 }, // 5: 주소가 글자가 아님
      { url: '   ' }, // 6: 주소가 비어 있음
      { url: link('theme', 1), friend: 7 }, // 7: 친구 칸이 글자가 아님
      { url: link('theme', 2), memo: { a: 1 } }, // 8: 메모 칸이 글자가 아님
      { url: link('theme', 3), createdAt: '어제' }, // 9: 시각이 숫자가 아님
      { url: link('theme', 4), updatedAt: Number.NaN }, // 10: 시각이 숫자가 아님(NaN은 JSON에서 null)
      { url: link('theme', 5), friend: '하늘', memo: '정상', createdAt: 1_600_000_000_000 }, // 11: 정상
    ]
    const result = await store.importBackup(backupText(items))
    expect(result).toEqual({
      ok: true,
      addedCount: 1,
      duplicateCount: 0,
      skippedCount: 11,
      skipped: [
        { index: 0, reason: 'notObject' },
        { index: 1, reason: 'notObject' },
        { index: 2, reason: 'notObject' },
        { index: 3, reason: 'notObject' },
        { index: 4, reason: 'missingUrl' },
        { index: 5, reason: 'missingUrl' },
        { index: 6, reason: 'missingUrl' },
        { index: 7, reason: 'badField' },
        { index: 8, reason: 'badField' },
        { index: 9, reason: 'badField' },
        { index: 10, reason: 'badField' },
      ],
    })
    const saved = await store.listLinks()
    expect(saved).toHaveLength(1)
    expect(saved[0]).toMatchObject({ contentId: '5', friend: '하늘', memo: '정상', createdAt: 1_600_000_000_000 })
  })

  it('건너뛴 항목이 있어도 나머지 정상 항목은 저장한다', async () => {
    const store = makeStore()
    const result = await store.importBackup(backupText([{ url: THEME_870 }, null, { url: WALL_535 }]))
    expect(result).toMatchObject({ ok: true, addedCount: 2, skippedCount: 1, skipped: [{ index: 1, reason: 'notObject' }] })
  })

  it.each([
    ['깨진 JSON', '{"app": "photowidget-linkbox", "items": ['],
    ['빈 글자', ''],
    ['공백뿐', '   '],
    ['JSON이 아닌 글', '안녕하세요'],
    ['잘린 파일', '{"app":"photowidget-link'],
  ])('%s은(는) 읽을 수 없다고 알려주고 저장소를 바꾸지 않는다', async (_name, text) => {
    const store = await filledStore()
    const before = await store.listLinks()
    await expect(store.importBackup(text)).resolves.toEqual({ ok: false, reason: 'unreadable' })
    expect(await store.listLinks()).toEqual(before)
  })

  it.each([
    ['null', 'null'],
    ['숫자', '123'],
    ['글자', '"hello"'],
    ['빈 객체', '{}'],
    ['항목 배열만 있는 파일', '[]'],
    ['items가 배열이 아님', JSON.stringify({ app: 'photowidget-linkbox', items: 'x' })],
    ['items가 없음', JSON.stringify({ app: 'photowidget-linkbox', version: 1 })],
    ['다른 앱의 파일', JSON.stringify({ app: 'other-app', items: [{ url: THEME_870 }] })],
    ['앱 이름이 없음', JSON.stringify({ items: [{ url: THEME_870 }] })],
  ])('JSON은 맞지만 백업 파일 모양이 아닌 경우(%s)는 형식이 다르다고 알려준다', async (_name, text) => {
    const store = await filledStore()
    const before = await store.listLinks()
    await expect(store.importBackup(text)).resolves.toEqual({ ok: false, reason: 'wrongFormat' })
    expect(await store.listLinks()).toEqual(before)
  })

  it('글자가 아닌 값을 넘겨도 죽지 않는다', async () => {
    const store = makeStore()
    await expect(store.importBackup(undefined as unknown as string)).resolves.toEqual({
      ok: false,
      reason: 'unreadable',
    })
    await expect(store.importBackup(42 as unknown as string)).resolves.toEqual({
      ok: false,
      reason: 'unreadable',
    })
  })
})

describe('저장소 오류', () => {
  it('저장소를 열 수 없으면 오류로 알린다(삼키지 않는다)', async () => {
    const store = makeStore()
    vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new DOMException('막힘', 'SecurityError')
    })
    await expect(store.listLinks()).rejects.toThrow()
    await expect(store.addLink({ url: THEME_870, source: 'share' })).rejects.toThrow()
    await expect(
      store.importBackup(JSON.stringify({ app: 'photowidget-linkbox', items: [{ url: THEME_870 }] })),
    ).rejects.toThrow()
  })

  it('막혔다가 풀리면 앱을 다시 켜지 않아도 다시 동작한다', async () => {
    const store = makeStore()
    const spy = vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new DOMException('막힘', 'SecurityError')
    })
    await expect(store.listLinks()).rejects.toThrow()
    spy.mockRestore()
    await expect(store.listLinks()).resolves.toEqual([])
    const added = await store.addLink({ url: THEME_870, source: 'share' })
    expect(added.status).toBe('added')
  })
})
