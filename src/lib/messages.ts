// 화면에 보여줄 문구와 값 꾸미기. 사용자는 개발자가 아니므로 쉬운 한국어만 쓴다.
import type { SkipReason } from './types'

/** 링크를 저장한 결과 */
export function formatAddSummary(added: number, duplicate: number): string {
  if (added > 0 && duplicate === 0) return added === 1 ? '저장했어요' : `${added}개 저장했어요`
  if (added > 0) return `${added}개 저장, ${duplicate}개는 이미 있었어요`
  if (duplicate === 1) return '이미 저장했어요'
  if (duplicate > 1) return `${duplicate}개 모두 이미 있었어요`
  return '저장할 링크가 없어요'
}

/** 백업 파일을 불러온 결과 */
export function formatImportSummary(added: number, duplicate: number, skipped: number): string {
  let text = `${added}개 추가`
  if (duplicate > 0) text += `, ${duplicate}개는 이미 있었어요`
  if (skipped > 0) text += `, ${skipped}개는 건너뛰었어요`
  else if (duplicate === 0) text += '했어요'
  return text
}

/** 샘플 데이터를 넣은 결과 */
export function formatSampleSummary(added: number, duplicate: number): string {
  if (added === 0) return '샘플은 이미 모두 들어 있어요'
  if (duplicate === 0) return `샘플 ${added}개를 넣었어요`
  return `샘플 ${added}개를 넣었어요, ${duplicate}개는 이미 있었어요`
}

export function describeSkipReason(reason: SkipReason): string {
  switch (reason) {
    case 'notObject':
      return '내용이 올바르지 않아요'
    case 'missingUrl':
      return '링크가 없어요'
    case 'badField':
      return '적힌 값이 올바르지 않아요'
  }
}

/** 2026년 12월 13일 */
export function formatSavedDate(timestamp: number): string {
  const date = new Date(timestamp)
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`
}

/** photowidget-linkbox-backup-20261213.json */
export function backupFileName(timestamp: number): string {
  const date = new Date(timestamp)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `photowidget-linkbox-backup-${date.getFullYear()}${month}${day}.json`
}

/** 새 탭으로 열어도 안전한 주소(http, https)만 돌려준다. 아니면 null. */
export function openableUrl(url: string): string | null {
  const trimmed = url.trim()
  return /^https?:\/\/\S+$/i.test(trimmed) ? trimmed : null
}
