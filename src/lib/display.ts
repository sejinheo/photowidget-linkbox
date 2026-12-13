// 화면에 보여주기만 하는 값. 저장·중복 판별에는 쓰지 않는다.

/** 친구 이름 첫 글자. 이름이 없으면 물음표 */
export function friendInitial(friend: string): string {
  const first = Array.from(friend.trim())[0]
  return first ?? '?'
}

/** 친구 이름으로 정하는 색 번호(0~5). 같은 이름은 언제나 같은 번호 */
export function friendColorIndex(friend: string, colorCount = 6): number {
  let hash = 0
  for (const char of friend.trim()) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) >>> 0
  return hash % colorCount
}

/** 종류 배지 글자: wallpaper → 배경화면, theme → 테마, 그 밖 → 포토위젯 */
export function kindLabel(type: string | undefined): string {
  if (type === 'wallpaper') return '배경화면'
  if (type === 'theme') return '테마'
  return '포토위젯'
}
