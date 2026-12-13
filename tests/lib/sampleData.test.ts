import { describe, expect, it } from 'vitest'
import { sampleLinks } from '../../src/lib/sampleData'
import { dedupKey, normalizeLink } from '../../src/lib/links'
import { friendNames } from '../../src/lib/friends'

const NOW = new Date(2026, 11, 13, 12).getTime()

describe('sampleLinks (영상 촬영용 가짜 데이터)', () => {
  const samples = sampleLinks(NOW)

  it('링크가 6개다', () => {
    expect(samples).toHaveLength(6)
  })

  it('친구는 하늘, 보리, 도토리뿐이고 각각 2개씩이다', () => {
    expect(friendNames(samples.map((s) => ({ friend: s.friend ?? '' })))).toEqual([
      '도토리',
      '보리',
      '하늘',
    ])
    for (const name of ['하늘', '보리', '도토리']) {
      expect(samples.filter((s) => s.friend === name)).toHaveLength(2)
    }
  })

  it('type이 theme과 wallpaper가 섞여 있다', () => {
    const types = new Set(samples.map((s) => new URL(s.url).searchParams.get('type')))
    expect(types).toEqual(new Set(['theme', 'wallpaper']))
  })

  it('모두 포토위젯 링크이고 서로 다른 링크다', () => {
    for (const s of samples) expect(normalizeLink(s.url)).not.toBeNull()
    expect(new Set(samples.map((s) => dedupKey(s.url))).size).toBe(6)
  })

  it('메모가 모두 있다', () => {
    for (const s of samples) expect((s.memo ?? '').trim()).not.toBe('')
  })

  it('저장 시각이 서로 달라서 목록에서 날짜가 다양하게 보인다', () => {
    expect(new Set(samples.map((s) => s.createdAt)).size).toBe(6)
    for (const s of samples) expect(s.createdAt).toBeLessThanOrEqual(NOW)
  })

  it('같은 시각을 주면 항상 같은 링크 묶음이라 다시 넣어도 중복으로 걸러진다', () => {
    expect(sampleLinks(NOW).map((s) => dedupKey(s.url))).toEqual(
      sampleLinks(NOW + 123456).map((s) => dedupKey(s.url)),
    )
  })

  it('출처는 manual이다', () => {
    for (const s of samples) expect(s.source).toBe('manual')
  })
})
