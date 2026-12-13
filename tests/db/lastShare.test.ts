import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearLastShare, loadLastShare, saveLastShare } from '../../src/db/lastShare'

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('마지막으로 받은 제목·내용·주소 보관', () => {
  it('아무것도 보관하지 않았으면 null', () => {
    expect(loadLastShare()).toBeNull()
  })

  it('보관한 값을 그대로 꺼낼 수 있다', () => {
    saveLastShare({ title: '', text: '하늘이 보냈어요 https://photowidget.net/open/preview/?type=theme&contentId=1', url: '' }, 1000)
    expect(loadLastShare()).toEqual({
      title: '',
      text: '하늘이 보냈어요 https://photowidget.net/open/preview/?type=theme&contentId=1',
      url: '',
      receivedAt: 1000,
    })
  })

  it('새로 받으면 이전 것을 덮어쓴다(마지막 하나만 보관)', () => {
    saveLastShare({ title: '', text: '첫째', url: '' }, 1)
    saveLastShare({ title: '', text: '둘째', url: '' }, 2)
    expect(loadLastShare()).toMatchObject({ text: '둘째', receivedAt: 2 })
  })

  it('받은 시각을 안 주면 지금 시각을 적는다', () => {
    saveLastShare({ title: 'a', text: '', url: '' })
    expect(loadLastShare()!.receivedAt).toBeGreaterThan(0)
  })

  it('제목·내용·주소 말고는 아무것도 보관하지 않는다(친구 이름 등 개인정보 제외)', () => {
    saveLastShare(
      { title: 'a', text: 'b', url: 'c', friend: '하늘', memo: '비밀 메모' } as unknown as {
        title: string
        text: string
        url: string
      },
      5,
    )
    const stored = Object.values(localStorage).join('')
    expect(stored).not.toContain('하늘')
    expect(stored).not.toContain('비밀 메모')
    const keys = Object.keys(JSON.parse(Object.values(localStorage)[0] as string)).sort()
    expect(keys).toEqual(['receivedAt', 'text', 'title', 'url'])
  })

  it('너무 긴 글은 잘라서 보관한다', () => {
    saveLastShare({ title: '', text: '가'.repeat(50_000), url: '' }, 1)
    expect(loadLastShare()!.text.length).toBeLessThanOrEqual(10_000)
  })

  it('지울 수 있다', () => {
    saveLastShare({ title: 'a', text: '', url: '' }, 1)
    clearLastShare()
    expect(loadLastShare()).toBeNull()
  })

  it('보관된 값이 깨져 있어도 던지지 않고 null', () => {
    localStorage.setItem('photowidget-linkbox:last-share', '{깨짐')
    expect(loadLastShare()).toBeNull()
    localStorage.setItem('photowidget-linkbox:last-share', JSON.stringify({ title: 1, text: [], url: null }))
    expect(loadLastShare()).toBeNull()
    localStorage.setItem('photowidget-linkbox:last-share', 'null')
    expect(loadLastShare()).toBeNull()
  })

  it('브라우저가 보관을 막아도 앱이 죽지 않는다', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('막힘', 'QuotaExceededError')
    })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('막힘', 'SecurityError')
    })
    expect(() => saveLastShare({ title: 'a', text: '', url: '' })).not.toThrow()
    expect(loadLastShare()).toBeNull()
    expect(() => clearLastShare()).not.toThrow()
  })
})
