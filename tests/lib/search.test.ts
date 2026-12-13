import { describe, expect, it } from 'vitest'
import { countByFriend, countWithoutFriend, filterLinks } from '../../src/lib/search'
import type { LinkItem } from '../../src/lib/types'

// 모든 이름은 가짜다(하늘, 보리, 도토리).
let n = 0
function item(partial: Partial<LinkItem> & { friend: string }): LinkItem {
  n += 1
  const url = `https://photowidget.net/open/preview/?type=theme&contentId=${n}`
  return {
    id: `id-${n}`,
    url,
    key: `theme:${n}`,
    type: 'theme',
    contentId: String(n),
    memo: '',
    rawText: '',
    source: 'share',
    createdAt: n,
    updatedAt: n,
    ...partial,
  }
}

const A = item({ friend: '하늘', memo: '봄 느낌 배경' })
const B = item({ friend: '보리', memo: '검은 고양이' })
const C = item({ friend: '하늘', memo: '바다 Ocean 위젯', url: 'https://photowidget.net/open/preview/?type=wallpaper&contentId=535' })
const D = item({ friend: '', memo: '이름 없는 메모' })
const ALL = [A, B, C, D]

describe('filterLinks - 친구 칩', () => {
  it('전체는 모두 돌려준다', () => {
    expect(filterLinks(ALL, { kind: 'all' }, '')).toEqual(ALL)
  })

  it('친구를 고르면 그 친구 것만', () => {
    expect(filterLinks(ALL, { kind: 'friend', name: '하늘' }, '')).toEqual([A, C])
  })

  it('이름 없음을 고르면 친구가 비어 있는 것만', () => {
    expect(filterLinks(ALL, { kind: 'none' }, '')).toEqual([D])
  })

  it('없는 친구를 고르면 빈 배열', () => {
    expect(filterLinks(ALL, { kind: 'friend', name: '도토리' }, '')).toEqual([])
  })
})

describe('filterLinks - 검색', () => {
  it('친구 이름으로 찾는다', () => {
    expect(filterLinks(ALL, { kind: 'all' }, '보리')).toEqual([B])
  })

  it('메모로 찾는다', () => {
    expect(filterLinks(ALL, { kind: 'all' }, '고양이')).toEqual([B])
  })

  it('링크 글자는 찾지 않는다(화면에 보이지 않으니까)', () => {
    expect(filterLinks(ALL, { kind: 'all' }, 'contentId=535')).toEqual([])
    expect(filterLinks(ALL, { kind: 'all' }, 'wallpaper')).toEqual([])
    expect(filterLinks(ALL, { kind: 'all' }, 'photowidget')).toEqual([])
  })

  it('영어 대소문자는 가리지 않는다', () => {
    expect(filterLinks(ALL, { kind: 'all' }, 'OCEAN')).toEqual([C])
  })

  it('앞뒤 공백은 무시하고, 빈 검색어는 필터하지 않는다', () => {
    expect(filterLinks(ALL, { kind: 'all' }, '   ')).toEqual(ALL)
    expect(filterLinks(ALL, { kind: 'all' }, ' 보리 ')).toEqual([B])
  })

  it('띄어쓰기로 나눈 낱말이 모두 들어 있어야 찾는다(친구 + 메모)', () => {
    expect(filterLinks(ALL, { kind: 'all' }, '하늘 바다')).toEqual([C])
    expect(filterLinks(ALL, { kind: 'all' }, '하늘 고양이')).toEqual([])
  })

  it('친구 칩과 검색을 함께 쓸 수 있다', () => {
    expect(filterLinks(ALL, { kind: 'friend', name: '하늘' }, '바다')).toEqual([C])
    expect(filterLinks(ALL, { kind: 'friend', name: '보리' }, '바다')).toEqual([])
  })

  it('찾는 게 없으면 빈 배열', () => {
    expect(filterLinks(ALL, { kind: 'all' }, '없는말')).toEqual([])
  })

  it('원래 배열을 바꾸지 않는다', () => {
    const copy = [...ALL]
    filterLinks(ALL, { kind: 'friend', name: '하늘' }, '봄')
    expect(ALL).toEqual(copy)
  })
})

describe('countByFriend / countWithoutFriend', () => {
  it('친구별 개수를 가나다순으로 센다', () => {
    expect(countByFriend(ALL)).toEqual([
      { name: '보리', count: 1 },
      { name: '하늘', count: 2 },
    ])
  })

  it('이름 없는 항목 수를 센다', () => {
    expect(countWithoutFriend(ALL)).toBe(1)
    expect(countWithoutFriend([A, B])).toBe(0)
  })

  it('비어 있으면 빈 결과', () => {
    expect(countByFriend([])).toEqual([])
    expect(countWithoutFriend([])).toBe(0)
  })
})
