import { beforeEach, describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { renderAt } from './helpers'

beforeEach(() => localStorage.clear())

describe('화면 주소', () => {
  it('/ 는 홈 화면을 연다', async () => {
    renderAt('/')
    expect(screen.getByRole('heading', { name: '링크박스' })).toBeInTheDocument()
    expect(await screen.findByText('아직 저장한 링크가 없어요')).toBeInTheDocument()
  })

  it('/share 는 저장 화면을 연다', () => {
    renderAt('/share?text=hello')
    expect(screen.getByRole('heading', { name: '링크 저장' })).toBeInTheDocument()
  })

  it('/settings 는 설정 화면을 연다', () => {
    renderAt('/settings')
    expect(screen.getByRole('heading', { name: '설정' })).toBeInTheDocument()
  })
})
