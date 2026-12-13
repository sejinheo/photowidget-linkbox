// 공유로 마지막에 받은 제목·내용·주소 원본을 하나만 보관한다(설정 화면에서 확인용).
// 링크 목록(IndexedDB)과 따로, 브라우저의 작은 보관함(localStorage)에 둔다.
// 친구 이름, 메모 같은 개인정보는 여기에 두지 않는다: 아래에서 세 칸과 받은 시각만 꺼내 적는다.

const STORAGE_KEY = 'photowidget-linkbox:last-share'
const MAX_LENGTH = 10_000

export interface ReceivedValues {
  title: string
  text: string
  url: string
}

export interface LastShare extends ReceivedValues {
  receivedAt: number
}

export function saveLastShare(values: ReceivedValues, receivedAt: number = Date.now()): void {
  const record: LastShare = {
    title: String(values.title ?? '').slice(0, MAX_LENGTH),
    text: String(values.text ?? '').slice(0, MAX_LENGTH),
    url: String(values.url ?? '').slice(0, MAX_LENGTH),
    receivedAt,
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(record))
  } catch {
    // 브라우저가 보관을 막아도 앱은 그대로 쓸 수 있어야 한다.
  }
}

export function loadLastShare(): LastShare | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null) return null
    const { title, text, url, receivedAt } = parsed as Record<string, unknown>
    if (
      typeof title !== 'string' ||
      typeof text !== 'string' ||
      typeof url !== 'string' ||
      typeof receivedAt !== 'number' ||
      !Number.isFinite(receivedAt)
    ) {
      return null
    }
    return { title, text, url, receivedAt }
  } catch {
    return null
  }
}

export function clearLastShare(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // 무시
  }
}
