// 화면에 보여줄 문구와 값 꾸미기. 사용자는 개발자가 아니므로 쉬운 한국어만 쓴다.

/** 링크를 저장한 결과 */
export function formatAddSummary(added: number, duplicate: number): string {
  if (added > 0 && duplicate === 0) return added === 1 ? '저장했어요' : `${added}개 저장했어요`
  if (added > 0) return `${added}개 저장, ${duplicate}개는 이미 있었어요`
  if (duplicate === 1) return '이미 저장했어요'
  if (duplicate > 1) return `${duplicate}개 모두 이미 있었어요`
  return '저장할 링크가 없어요'
}

/** 2026년 12월 13일 */
export function formatSavedDate(timestamp: number): string {
  const date = new Date(timestamp)
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`
}

/** 새 탭으로 열어도 안전한 주소(http, https)만 돌려준다. 아니면 null. */
export function openableUrl(url: string): string | null {
  const trimmed = url.trim()
  return /^https?:\/\/\S+$/i.test(trimmed) ? trimmed : null
}
