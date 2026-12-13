import { describe, expect, it } from 'vitest'
import {
  formatAddSummary,
  formatSavedDate,
  openableUrl,
} from '../../src/lib/messages'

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

describe('formatSavedDate', () => {
  it('년 월 일로 보여준다', () => {
    expect(formatSavedDate(new Date(2026, 11, 13, 12).getTime())).toBe('2026년 12월 13일')
  })
  it('한 자리 월·일은 0을 붙이지 않는다', () => {
    expect(formatSavedDate(new Date(2026, 2, 5, 12).getTime())).toBe('2026년 3월 5일')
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
