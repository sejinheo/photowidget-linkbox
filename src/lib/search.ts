import { friendNames } from './friends'
import type { LinkItem } from './types'

/** 홈의 친구 칩: 전체 / 이름 없음 / 특정 친구 */
export type FriendFilter =
  | { kind: 'all' }
  | { kind: 'none' }
  | { kind: 'friend'; name: string }

/**
 * 친구 칩과 검색어로 목록을 거른다.
 * 검색어는 띄어쓰기로 나눈 낱말이 친구·메모·링크 글자 어딘가에 모두 들어 있어야 찾는다(대소문자 무시).
 */
export function filterLinks(
  links: readonly LinkItem[],
  filter: FriendFilter,
  query: string,
): LinkItem[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  return links.filter((link) => {
    const friend = link.friend.trim()
    if (filter.kind === 'friend' && friend !== filter.name) return false
    if (filter.kind === 'none' && friend !== '') return false
    if (terms.length === 0) return true
    const haystack = `${friend}\n${link.memo}\n${link.url}`.toLowerCase()
    return terms.every((term) => haystack.includes(term))
  })
}

export function countByFriend(
  links: readonly LinkItem[],
): Array<{ name: string; count: number }> {
  return friendNames(links).map((name) => ({
    name,
    count: links.filter((link) => link.friend.trim() === name).length,
  }))
}

export function countWithoutFriend(links: readonly LinkItem[]): number {
  return links.filter((link) => link.friend.trim() === '').length
}
