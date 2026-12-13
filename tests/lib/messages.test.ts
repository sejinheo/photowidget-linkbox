import { describe, expect, it } from 'vitest'
import {
  backupFileName,
  describeSkipReason,
  formatAddSummary,
  formatImportSummary,
  formatSampleSummary,
  formatSavedDate,
  openableUrl,
} from '../../src/lib/messages'

const DEV_WORDS = ['JSON', 'IndexedDB', 'parse', '파싱', 'dedup', 'key']

describe('formatAddSummary (저장 결과)', () => {
  it('링크 1개를 새로 저장', () => {
    expect(formatAddSummary(1, 0)).toBe('저장했어요')
  })
  it('여러 개를 모두 새로 저장', () => {
    expect(formatAddSummary(3, 0)).toBe('3개 저장했어요')
  })
  it('새로 저장 + 이미 있던 것', () => {
    expect(formatAddSummary(2, 1)).toBe('2개 저장, 1개는 이미 있었어요')
  })
  it('모두 이미 있던 것', () => {
    expect(formatAddSummary(0, 1)).toBe('이미 저장했어요')
    expect(formatAddSummary(0, 3)).toBe('3개 모두 이미 있었어요')
  })
  it('아무것도 없으면 안내', () => {
    expect(formatAddSummary(0, 0)).toBe('저장할 링크가 없어요')
  })
})

describe('formatImportSummary (백업 불러오기 결과)', () => {
  it('추가만 있을 때', () => {
    expect(formatImportSummary(5, 0, 0)).toBe('5개 추가했어요')
  })
  it('추가 + 이미 있었어요 + 건너뛰었어요', () => {
    expect(formatImportSummary(3, 2, 1)).toBe('3개 추가, 2개는 이미 있었어요, 1개는 건너뛰었어요')
  })
  it('건너뛴 것만 있을 때', () => {
    expect(formatImportSummary(0, 0, 2)).toBe('0개 추가, 2개는 건너뛰었어요')
  })
  it('모두 이미 있었을 때', () => {
    expect(formatImportSummary(0, 4, 0)).toBe('0개 추가, 4개는 이미 있었어요')
  })
})

describe('formatSampleSummary (샘플 데이터 넣기 결과)', () => {
  it('모두 새로 넣었을 때', () => {
    expect(formatSampleSummary(6, 0)).toBe('샘플 6개를 넣었어요')
  })
  it('일부만 새로 넣었을 때', () => {
    expect(formatSampleSummary(2, 4)).toBe('샘플 2개를 넣었어요, 4개는 이미 있었어요')
  })
  it('이미 모두 넣어 둔 경우', () => {
    expect(formatSampleSummary(0, 6)).toBe('샘플은 이미 모두 들어 있어요')
  })
})

describe('describeSkipReason', () => {
  it('건너뛴 이유를 쉬운 말로 알려준다', () => {
    expect(describeSkipReason('notObject')).toMatch(/올바르지/)
    expect(describeSkipReason('missingUrl')).toMatch(/링크가 없/)
    expect(describeSkipReason('badField')).toMatch(/올바르지/)
  })
  it('개발 용어를 쓰지 않는다', () => {
    for (const reason of ['notObject', 'missingUrl', 'badField'] as const) {
      for (const word of DEV_WORDS) expect(describeSkipReason(reason)).not.toContain(word)
    }
  })
})

describe('formatSavedDate', () => {
  it('년 월 일로 보여준다', () => {
    expect(formatSavedDate(new Date(2026, 11, 13, 12).getTime())).toBe('2026년 12월 13일')
  })
  it('한 자리 월·일은 0을 붙이지 않는다', () => {
    expect(formatSavedDate(new Date(2026, 2, 5, 12).getTime())).toBe('2026년 3월 5일')
  })
})

describe('backupFileName', () => {
  it('날짜가 들어간 파일 이름을 만든다', () => {
    expect(backupFileName(new Date(2026, 11, 3, 12).getTime())).toBe(
      'photowidget-linkbox-backup-20261203.json',
    )
  })
})

describe('openableUrl (새 탭으로 열어도 안전한 주소만)', () => {
  it('http, https만 허용한다', () => {
    expect(openableUrl('https://photowidget.net/open/preview/?type=theme&contentId=1')).toBe(
      'https://photowidget.net/open/preview/?type=theme&contentId=1',
    )
    expect(openableUrl('http://photowidget.net/open/preview/?type=theme&contentId=1')).not.toBeNull()
  })
  it('앞뒤 공백은 지운다', () => {
    expect(openableUrl('  https://example.com/a ')).toBe('https://example.com/a')
  })
  it('그 밖의 방식은 열지 않는다', () => {
    expect(openableUrl('javascript:alert(1)')).toBeNull()
    expect(openableUrl('data:text/html,hi')).toBeNull()
    expect(openableUrl('ftp://example.com/a')).toBeNull()
    expect(openableUrl('링크 아님')).toBeNull()
    expect(openableUrl('')).toBeNull()
  })
})
