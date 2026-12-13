import { describe, expect, it } from 'vitest'
import { describeStorageError } from '../../src/db/errors'

const DEV_WORDS = ['IndexedDB', 'DOMException', 'JSON', 'QuotaExceeded', 'SecurityError']

describe('describeStorageError', () => {
  it('저장 공간이 가득 찬 경우를 알려준다', () => {
    const message = describeStorageError(new DOMException('full', 'QuotaExceededError'))
    expect(message).toMatch(/가득/)
  })

  it('저장소를 못 쓰는 경우(막힘 등)를 알려준다', () => {
    const message = describeStorageError(new DOMException('blocked', 'SecurityError'))
    expect(message).toMatch(/저장/)
    expect(message).not.toMatch(/가득/)
  })

  it('알 수 없는 오류도 쉬운 말로 알려준다', () => {
    expect(describeStorageError('이상한 값')).toMatch(/저장/)
    expect(describeStorageError(undefined)).toMatch(/저장/)
    expect(describeStorageError(new Error('boom'))).toMatch(/저장/)
  })

  it('화면에 개발 용어를 쓰지 않는다', () => {
    const errors = [
      new DOMException('full', 'QuotaExceededError'),
      new DOMException('blocked', 'SecurityError'),
      new Error('IndexedDB exploded'),
    ]
    for (const error of errors) {
      const message = describeStorageError(error)
      for (const word of DEV_WORDS) expect(message).not.toContain(word)
    }
  })
})
