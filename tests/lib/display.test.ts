import { describe, expect, it } from 'vitest'
import { friendColorIndex, friendInitial, kindLabel } from '../../src/lib/display'

describe('kindLabel (종류 배지 글자)', () => {
  it('wallpaper는 배경화면, theme는 테마, 그 밖은 포토위젯', () => {
    expect(kindLabel('wallpaper')).toBe('배경화면')
    expect(kindLabel('theme')).toBe('테마')
    expect(kindLabel('sticker')).toBe('포토위젯')
    expect(kindLabel(undefined)).toBe('포토위젯')
  })
})

describe('friendInitial', () => {
  it('이름의 첫 글자', () => {
    expect(friendInitial('하늘')).toBe('하')
    expect(friendInitial('  보리 ')).toBe('보')
    expect(friendInitial('Dotori')).toBe('D')
  })
  it('이름이 없으면 물음표', () => {
    expect(friendInitial('')).toBe('?')
    expect(friendInitial('   ')).toBe('?')
  })
})

describe('friendColorIndex', () => {
  it('같은 이름은 언제나 같은 색 번호이고, 0~5 안이다', () => {
    for (const name of ['하늘', '보리', '도토리', '', 'Dotori']) {
      const index = friendColorIndex(name)
      expect(index).toBe(friendColorIndex(name))
      expect(index).toBeGreaterThanOrEqual(0)
      expect(index).toBeLessThan(6)
    }
  })
  it('앞뒤 공백은 같은 이름으로 본다', () => {
    expect(friendColorIndex(' 하늘 ')).toBe(friendColorIndex('하늘'))
  })
  it('여러 친구가 한 가지 색으로만 몰리지 않는다', () => {
    const names = ['하늘', '보리', '도토리', '구름', '바다', '노을', '단비', '새벽']
    expect(new Set(names.map((name) => friendColorIndex(name))).size).toBeGreaterThan(2)
  })
})
