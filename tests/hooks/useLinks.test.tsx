import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import { createLinkStore } from '../../src/db/linkStore'
import { useLinks } from '../../src/hooks/useLinks'

// 모든 이름은 가짜다(하늘, 보리, 도토리).
let dbCount = 0

function makeStore() {
  dbCount += 1
  let clock = 1_700_000_000_000
  let idCount = 0
  return createLinkStore({
    dbName: `hook-test-${dbCount}`,
    now: () => (clock += 1000),
    newId: () => `id-${(idCount += 1)}`,
  })
}

const link = (type: string, contentId: number | string) =>
  `https://photowidget.net/open/preview/?type=${type}&contentId=${contentId}`

const THEME_870 = link('theme', 870)
const WALL_535 = link('wallpaper', 535)
const DEV_WORDS = ['IndexedDB', 'DOMException', 'JSON', 'QuotaExceeded', 'SecurityError']

afterEach(() => {
  vi.restoreAllMocks()
})

async function loaded(store = makeStore()) {
  const hook = renderHook(() => useLinks(store))
  await waitFor(() => expect(hook.result.current.loading).toBe(false))
  return { store, ...hook }
}

describe('useLinks - 불러오기', () => {
  it('처음에는 불러오는 중이고, 끝나면 빈 목록과 오류 없음', async () => {
    const store = makeStore()
    const { result } = renderHook(() => useLinks(store))
    expect(result.current.loading).toBe(true)
    expect(result.current.links).toEqual([])
    expect(result.current.error).toBeNull()
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.links).toEqual([])
    expect(result.current.friends).toEqual([])
    expect(result.current.error).toBeNull()
  })

  it('이미 저장된 목록과 친구 목록을 보여준다', async () => {
    const store = makeStore()
    await store.addLink({ url: THEME_870, friend: '하늘', source: 'share' })
    await store.addLink({ url: WALL_535, friend: '보리', source: 'share' })
    const { result } = await loaded(store)
    expect(result.current.links).toHaveLength(2)
    expect(result.current.friends).toEqual(['보리', '하늘'])
  })
})

describe('useLinks - 추가·수정·삭제', () => {
  it('추가하면 목록이 바뀌고 added 결과를 돌려준다', async () => {
    const { result } = await loaded()
    let outcome: Awaited<ReturnType<typeof result.current.addLink>>
    await act(async () => {
      outcome = await result.current.addLink({ url: THEME_870, friend: '하늘', memo: '메모', source: 'share' })
    })
    expect(outcome!).toMatchObject({ status: 'added', item: { friend: '하늘', key: 'theme:870' } })
    expect(result.current.links).toHaveLength(1)
    expect(result.current.friends).toEqual(['하늘'])
  })

  it('같은 링크를 다시 추가하면 duplicate와 기존 항목을 돌려주고 목록은 그대로', async () => {
    const { result } = await loaded()
    await act(async () => {
      await result.current.addLink({ url: THEME_870, friend: '하늘', memo: '먼저 저장', source: 'share' })
    })
    let outcome: Awaited<ReturnType<typeof result.current.addLink>>
    await act(async () => {
      outcome = await result.current.addLink({ url: THEME_870, friend: '보리', source: 'share' })
    })
    expect(outcome!).toMatchObject({ status: 'duplicate', item: { friend: '하늘', memo: '먼저 저장' } })
    expect(result.current.links).toHaveLength(1)
    expect(result.current.error).toBeNull()
  })

  it('여러 개를 한 번에 추가하면 새로 저장된 개수와 이미 있던 개수를 알려준다', async () => {
    const { result } = await loaded()
    await act(async () => {
      await result.current.addLink({ url: THEME_870, source: 'share' })
    })
    let outcome: Awaited<ReturnType<typeof result.current.addLinks>>
    await act(async () => {
      outcome = await result.current.addLinks([
        { url: THEME_870, source: 'share' },
        { url: WALL_535, source: 'share' },
      ])
    })
    expect(outcome!).toMatchObject({ addedCount: 1, duplicateCount: 1, invalidCount: 0 })
    expect(result.current.links).toHaveLength(2)
  })

  it('수정하면 목록에 반영된다', async () => {
    const { result } = await loaded()
    await act(async () => {
      await result.current.addLink({ url: THEME_870, friend: '하늘', source: 'share' })
    })
    const id = result.current.links[0].id
    await act(async () => {
      await result.current.updateLink(id, { friend: '보리', memo: '고침' })
    })
    expect(result.current.links[0]).toMatchObject({ friend: '보리', memo: '고침' })
    expect(result.current.friends).toEqual(['보리'])
  })

  it('없는 항목을 수정하면 null(못 찾음)이고 오류는 아니다', async () => {
    const { result } = await loaded()
    let outcome: Awaited<ReturnType<typeof result.current.updateLink>>
    await act(async () => {
      outcome = await result.current.updateLink('없는-아이디', { friend: '하늘' })
    })
    expect(outcome!).toBeNull()
    expect(result.current.error).toBeNull()
  })

  it('삭제하면 목록에서 사라진다', async () => {
    const { result } = await loaded()
    await act(async () => {
      await result.current.addLinks([
        { url: THEME_870, source: 'share' },
        { url: WALL_535, source: 'share' },
      ])
    })
    const id = result.current.links[0].id
    let outcome: boolean | undefined
    await act(async () => {
      outcome = await result.current.deleteLink(id)
    })
    expect(outcome).toBe(true)
    expect(result.current.links).toHaveLength(1)
  })

  it('전체 삭제', async () => {
    const { result } = await loaded()
    await act(async () => {
      await result.current.addLink({ url: THEME_870, source: 'share' })
    })
    await act(async () => {
      await result.current.clearLinks()
    })
    expect(result.current.links).toEqual([])
  })

  it('빈 주소를 추가하면 invalid이고 목록은 그대로', async () => {
    const { result } = await loaded()
    let outcome: Awaited<ReturnType<typeof result.current.addLink>>
    await act(async () => {
      outcome = await result.current.addLink({ url: '  ', source: 'manual' })
    })
    expect(outcome!).toEqual({ status: 'invalid' })
    expect(result.current.links).toEqual([])
    expect(result.current.error).toBeNull()
  })
})

describe('useLinks - 백업', () => {
  it('내보낸 백업을 다른 저장소에서 불러오면 목록에 나타난다', async () => {
    const source = makeStore()
    await source.addLink({ url: THEME_870, friend: '도토리', source: 'share' })
    const text = JSON.stringify(await source.exportBackup())

    const { result } = await loaded()
    let outcome: Awaited<ReturnType<typeof result.current.importBackup>>
    await act(async () => {
      outcome = await result.current.importBackup(text)
    })
    expect(outcome!).toMatchObject({ ok: true, addedCount: 1, duplicateCount: 0, skippedCount: 0 })
    expect(result.current.links).toHaveLength(1)
    expect(result.current.friends).toEqual(['도토리'])
  })

  it('깨진 파일을 불러와도 앱이 죽지 않고, 오류가 아니라 결과로 알려준다', async () => {
    const { result } = await loaded()
    await act(async () => {
      await result.current.addLink({ url: THEME_870, source: 'share' })
    })
    let outcome: Awaited<ReturnType<typeof result.current.importBackup>>
    await act(async () => {
      outcome = await result.current.importBackup('{깨진 파일')
    })
    expect(outcome!).toEqual({ ok: false, reason: 'unreadable' })
    expect(result.current.links).toHaveLength(1)
    expect(result.current.error).toBeNull()
  })

  it('백업 내보내기는 현재 목록 전체를 돌려준다', async () => {
    const { result } = await loaded()
    await act(async () => {
      await result.current.addLink({ url: THEME_870, source: 'share' })
    })
    let backup: Awaited<ReturnType<typeof result.current.exportBackup>>
    await act(async () => {
      backup = await result.current.exportBackup()
    })
    expect(backup!).toMatchObject({ app: 'photowidget-linkbox', version: 1 })
    expect(backup!.items).toHaveLength(1)
  })
})

describe('useLinks - 저장소 오류', () => {
  it('목록을 못 불러오면 오류 문구를 돌려주고 앱은 죽지 않는다', async () => {
    const store = makeStore()
    vi.spyOn(store, 'listLinks').mockRejectedValue(new DOMException('가득 참', 'QuotaExceededError'))
    const { result } = await loaded(store)
    expect(result.current.links).toEqual([])
    expect(result.current.error).toEqual(expect.any(String))
    expect(result.current.error).toMatch(/가득/)
    for (const word of DEV_WORDS) expect(result.current.error).not.toContain(word)
  })

  it('브라우저가 저장소를 막으면 쉬운 말로 오류를 보여준다', async () => {
    const store = makeStore()
    vi.spyOn(indexedDB, 'open').mockImplementation(() => {
      throw new DOMException('막힘', 'SecurityError')
    })
    const { result } = await loaded(store)
    expect(result.current.error).toMatch(/저장/)
    for (const word of DEV_WORDS) expect(result.current.error).not.toContain(word)
  })

  it('저장 중 오류가 나면 undefined를 돌려주고 오류 문구를 채우며 기존 목록은 유지한다', async () => {
    const store = makeStore()
    await store.addLink({ url: THEME_870, friend: '하늘', source: 'share' })
    const { result } = await loaded(store)
    vi.spyOn(store, 'addLink').mockRejectedValue(new DOMException('가득 참', 'QuotaExceededError'))
    let outcome: Awaited<ReturnType<typeof result.current.addLink>>
    await act(async () => {
      outcome = await result.current.addLink({ url: WALL_535, source: 'share' })
    })
    expect(outcome!).toBeUndefined()
    expect(result.current.error).toMatch(/가득/)
    expect(result.current.links).toHaveLength(1)
    expect(result.current.loading).toBe(false)
  })

  it('수정·삭제·전체 삭제·불러오기 중 오류도 같은 방식으로 알린다', async () => {
    const store = makeStore()
    await store.addLink({ url: THEME_870, source: 'share' })
    const { result } = await loaded(store)
    const id = result.current.links[0].id
    const failure = new DOMException('가득 참', 'QuotaExceededError')
    vi.spyOn(store, 'updateLink').mockRejectedValue(failure)
    vi.spyOn(store, 'deleteLink').mockRejectedValue(failure)
    vi.spyOn(store, 'clearLinks').mockRejectedValue(failure)
    vi.spyOn(store, 'importBackup').mockRejectedValue(failure)
    vi.spyOn(store, 'addLinks').mockRejectedValue(failure)

    const outcomes: unknown[] = []
    await act(async () => {
      outcomes.push(await result.current.updateLink(id, { friend: '보리' }))
      outcomes.push(await result.current.deleteLink(id))
      outcomes.push(await result.current.clearLinks())
      outcomes.push(await result.current.importBackup('{}'))
      outcomes.push(await result.current.addLinks([{ url: WALL_535, source: 'share' }]))
    })
    expect(outcomes).toEqual([undefined, undefined, undefined, undefined, undefined])
    expect(result.current.error).toMatch(/가득/)
    expect(result.current.links).toHaveLength(1)
  })

  it('다시 불러오면 오류가 사라지고 목록이 돌아온다', async () => {
    const store = makeStore()
    await store.addLink({ url: THEME_870, friend: '하늘', source: 'share' })
    const spy = vi.spyOn(store, 'listLinks').mockRejectedValue(new DOMException('막힘', 'SecurityError'))
    const { result } = await loaded(store)
    expect(result.current.error).not.toBeNull()
    spy.mockRestore()
    await act(async () => {
      await result.current.reload()
    })
    expect(result.current.error).toBeNull()
    expect(result.current.links).toHaveLength(1)
  })

  it('저장은 됐는데 목록 새로고침만 실패해도 저장 결과는 돌려준다', async () => {
    const store = makeStore()
    const { result } = await loaded(store)
    vi.spyOn(store, 'listLinks').mockRejectedValue(new DOMException('막힘', 'SecurityError'))
    let outcome: Awaited<ReturnType<typeof result.current.addLink>>
    await act(async () => {
      outcome = await result.current.addLink({ url: THEME_870, source: 'share' })
    })
    expect(outcome!).toMatchObject({ status: 'added' })
    expect(result.current.error).not.toBeNull()
  })
})
