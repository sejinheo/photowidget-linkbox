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

describe('저장소 오류', () => {
  it('저장소를 열 수 없으면 오류로 알린다(삼키지 않는다)', async () => {
    const store = makeStore()
    vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new DOMException('막힘', 'SecurityError')
    })
    await expect(store.listLinks()).rejects.toThrow()
    await expect(store.addLink({ url: THEME_870, source: 'share' })).rejects.toThrow()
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
