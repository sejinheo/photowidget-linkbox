// 저장 항목과 저장소가 주고받는 값의 모양.

export type LinkSource = 'share' | 'manual' | 'import'

export interface LinkItem {
  id: string
  /** 받은 링크 그대로(앞뒤 공백, 끝의 문장 부호만 뗀 것) */
  url: string
  /** "같은 링크인지" 비교하는 키. dedupKey(url) */
  key: string
  /** 링크에 적힌 type 글자. 의미는 해석하지 않는다 */
  type?: string
  /** 링크에 적힌 contentId 글자. 의미는 해석하지 않는다 */
  contentId?: string
  friend: string
  memo: string
  /** 공유로 받은 원문 */
  rawText: string
  source: LinkSource
  /** 저장 시각(밀리초) */
  createdAt: number
  updatedAt: number
}

export interface NewLinkInput {
  url: string
  friend?: string
  memo?: string
  rawText?: string
  source: LinkSource
  /** 안 주면 지금 시각. 백업을 불러올 때 원래 시각을 지키려고 쓴다 */
  createdAt?: number
  updatedAt?: number
}

/** 추가 결과: 새로 저장 / 이미 있음(기존 항목을 함께 돌려줌) / 잘못된 입력(빈 주소) */
export type AddResult =
  | { status: 'added'; item: LinkItem }
  | { status: 'duplicate'; item: LinkItem }
  | { status: 'invalid' }

export interface AddManyResult {
  /** 넣은 순서대로의 결과 */
  results: AddResult[]
  addedCount: number
  duplicateCount: number
  invalidCount: number
}

export interface LinkPatch {
  friend?: string
  memo?: string
}

export const BACKUP_APP = 'photowidget-linkbox'
export const BACKUP_VERSION = 1

export interface BackupFile {
  app: typeof BACKUP_APP
  version: number
  /** ISO 시각 글자 */
  exportedAt: string
  items: LinkItem[]
}

/** 건너뛴 이유: 항목이 객체가 아님 / 주소가 없거나 비어 있음 / 칸의 종류가 엉뚱함 */
export type SkipReason = 'notObject' | 'missingUrl' | 'badField'

export interface SkippedItem {
  /** 파일 안에서 몇 번째 항목인지(0부터) */
  index: number
  reason: SkipReason
}

export type ImportResult =
  | { ok: false; reason: 'unreadable' | 'wrongFormat' }
  | {
      ok: true
      addedCount: number
      duplicateCount: number
      skippedCount: number
      skipped: SkippedItem[]
    }
