import { describe, expect, it } from 'vitest'
import { friendNames } from '../../src/lib/friends'

describe('friendNames', () => {
  it('친구 이름을 중복 없이 가나다순으로 모은다', () => {
    const items = [
      { friend: '하늘' },
      { friend: '도토리' },
      { friend: '하늘' },
      { friend: '보리' },
    ]
    expect(friendNames(items)).toEqual(['도토리', '보리', '하늘'])
  })

  it('비어 있거나 공백뿐인 이름은 뺀다', () => {
    expect(friendNames([{ friend: '' }, { friend: '   ' }, { friend: '보리' }])).toEqual([
      '보리',
    ])
  })

  it('앞뒤 공백이 달라도 같은 이름으로 본다', () => {
    expect(friendNames([{ friend: '보리' }, { friend: ' 보리 ' }])).toEqual(['보리'])
  })

  it('항목이 없으면 빈 배열', () => {
    expect(friendNames([])).toEqual([])
  })
})
