import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from '../src/App'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

describe('화면 주소', () => {
  it('/ 는 홈 화면을 연다', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { name: '홈' })).toBeInTheDocument()
  })

  it('/share 는 저장 화면을 연다', () => {
    renderAt('/share?text=hello')
    expect(screen.getByRole('heading', { name: '저장' })).toBeInTheDocument()
  })

  it('/settings 는 설정 화면을 연다', () => {
    renderAt('/settings')
    expect(screen.getByRole('heading', { name: '설정' })).toBeInTheDocument()
  })
})
