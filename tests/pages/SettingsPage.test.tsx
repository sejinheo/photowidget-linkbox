import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { fakeLinks } from '../fixtures'
import { makeStore, renderAt } from '../helpers'

describe('설정', () => {
  it('전체 삭제만 있고, 백업·샘플 같은 다른 기능은 없다', () => {
    renderAt('/settings')
    expect(screen.getByRole('heading', { name: '설정' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(['전체 삭제'])
    expect(document.body.textContent).not.toMatch(/백업|샘플/)
  })

  it('저장한 링크가 없으면 전체 삭제를 누를 수 없다', () => {
    renderAt('/settings')
    expect(screen.getByRole('button', { name: '전체 삭제' })).toBeDisabled()
  })

  it('먼저 물어보고, 취소하면 그대로 두고, 확인하면 모두 지운다', async () => {
    const store = makeStore()
    await store.addLinks(fakeLinks(Date.now()))
    const { user } = renderAt('/settings', store)
    const button = screen.getByRole('button', { name: '전체 삭제' })
    await waitFor(() => expect(button).toBeEnabled())

    await user.click(button)
    const dialog = screen.getByRole('alertdialog', { name: '모두 지울까요?' })
    expect(dialog).toHaveTextContent('저장한 링크 6개를 모두 지워요')
    await user.click(within(dialog).getByRole('button', { name: '취소' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(await store.listLinks()).toHaveLength(6)

    await user.click(button)
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: '모두 지우기' }))
    expect(await screen.findByText('저장한 링크를 모두 지웠어요')).toBeInTheDocument()
    expect(await store.listLinks()).toEqual([])
  })
})
