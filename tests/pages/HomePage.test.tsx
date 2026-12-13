import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { fakeLinks } from '../fixtures'
import { DEV_WORDS, makeStore, photoLink, renderAt } from '../helpers'


async function homeWithSamples() {
  const store = makeStore()
  await store.addLinks(fakeLinks(Date.now()))
  const view = renderAt('/', store)
  await screen.findByText('링크 6개')
  return { ...view, store }
}

const cards = () => screen.getAllByRole('listitem')

describe('홈 - 상태', () => {
  it('불러오는 동안에는 불러오는 중이라고 알려 준다', async () => {
    renderAt('/')
    expect(screen.getByRole('status')).toHaveTextContent('불러오는 중이에요')
    await screen.findByText('아직 저장한 링크가 없어요')
    expect(screen.queryByText('불러오는 중이에요…')).not.toBeInTheDocument()
  })

  it('저장한 링크가 없으면 안내와 한 줄 사용법을 보여주고, 설정 링크가 있다', async () => {
    renderAt('/')
    expect(await screen.findByText('아직 저장한 링크가 없어요')).toBeInTheDocument()
    expect(screen.getByText(/공유 버튼을 누르고/)).toHaveTextContent('링크박스')
    expect(screen.getByRole('link', { name: '설정' })).toHaveAttribute('href', '/settings')
    expect(document.body.textContent).not.toMatch(DEV_WORDS)
  })

  it('저장소 오류가 나면 쉬운 말과 다시 시도 버튼을 보여주고, 누르면 다시 불러온다', async () => {
    const store = makeStore()
    await store.addLinks(fakeLinks(Date.now()))
    vi.spyOn(store, 'listLinks').mockRejectedValueOnce(new Error('boom'))
    const { user } = renderAt('/', store)
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('링크를 저장하는 곳을 쓸 수 없어요')
    expect(alert.textContent).not.toMatch(DEV_WORDS)
    await user.click(screen.getByRole('button', { name: '다시 시도' }))
    expect(await screen.findByText('링크 6개')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('홈 - 목록', () => {
  it('카드에 친구, 메모, 저장한 날짜가 보이고 링크는 새 탭으로 열린다', async () => {
    await homeWithSamples()
    const first = cards()[0]
    expect(within(first).getByText('하늘')).toBeInTheDocument()
    expect(within(first).getByText('봄 느낌 파스텔 꾸미기')).toBeInTheDocument()
    expect(within(first).getByText(/^\d{4}년 \d{1,2}월 \d{1,2}일$/)).toBeInTheDocument()
    const open = within(first).getByRole('link', { name: '하늘 링크 열기' })
    expect(open).toHaveAttribute('href', expect.stringContaining('https://photowidget.net/open/preview/'))
    expect(open).toHaveAttribute('target', '_blank')
    expect(open).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })

  it('친구 칩에 전체와 친구별 개수가 보이고, 누르면 그 친구 것만 보인다', async () => {
    const { user } = await homeWithSamples()
    const group = screen.getByRole('group', { name: '친구 고르기' })
    expect(within(group).getByRole('button', { name: '전체 6' })).toHaveAttribute('aria-pressed', 'true')
    for (const name of ['도토리', '보리', '하늘']) {
      expect(within(group).getByRole('button', { name: `${name} 2` })).toBeInTheDocument()
    }
    await user.click(within(group).getByRole('button', { name: '보리 2' }))
    expect(screen.getByText('링크 2개')).toBeInTheDocument()
    expect(cards()).toHaveLength(2)
    for (const card of cards()) expect(within(card).getByText('보리')).toBeInTheDocument()
    expect(within(group).getByRole('button', { name: '보리 2' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(within(group).getByRole('button', { name: '전체 6' }))
    expect(cards()).toHaveLength(6)
  })

  it('검색은 친구, 메모, 링크 글자에서 찾는다', async () => {
    const { user } = await homeWithSamples()
    const box = screen.getByLabelText('찾기')
    await user.type(box, '고양이')
    expect(cards()).toHaveLength(1)
    expect(within(cards()[0]).getByText('검은 고양이 위젯')).toBeInTheDocument()

    await user.clear(box)
    await user.type(box, '도토리')
    expect(cards()).toHaveLength(2)

    // 링크 글자로는 찾지 않는다
    await user.clear(box)
    await user.type(box, 'contentId=9104')
    expect(screen.getByText('찾는 링크가 없어요')).toBeInTheDocument()
  })

  it('검색창 안내 문구는 "친구, 메모로 찾기"', async () => {
    await homeWithSamples()
    expect(screen.getByPlaceholderText('친구, 메모로 찾기')).toBeInTheDocument()
  })

  it('카드에 종류 배지가 붙는다(wallpaper는 배경화면, theme는 테마, 그 밖은 포토위젯)', async () => {
    const store = makeStore()
    await store.addLinks([
      { url: photoLink('wallpaper', 535), friend: '하늘', memo: '구름 배경', source: 'share' },
      { url: photoLink('theme', 870), friend: '보리', memo: '고양이 위젯', source: 'share' },
      { url: photoLink('sticker', 12), friend: '도토리', memo: '새 종류', source: 'share' },
    ])
    renderAt('/', store)
    await screen.findByText('링크 3개')
    const badgeOf = (memo: string) =>
      within(screen.getByText(memo).closest('li') as HTMLElement).getByTestId('kind-badge')
    expect(badgeOf('구름 배경')).toHaveTextContent('배경화면')
    expect(badgeOf('고양이 위젯')).toHaveTextContent('테마')
    expect(badgeOf('새 종류')).toHaveTextContent('포토위젯')
  })

  it('카드 왼쪽 동그라미에 친구 이름 첫 글자가 들어가고, 같은 친구는 같은 색이다', async () => {
    await homeWithSamples()
    const circles = screen.getAllByTestId('friend-initial')
    expect(circles).toHaveLength(6)
    const byInitial = (initial: string) => circles.filter((circle) => circle.textContent === initial)
    expect(byInitial('하')).toHaveLength(2)
    expect(byInitial('보')).toHaveLength(2)
    expect(byInitial('도')).toHaveLength(2)
    const [a, b] = byInitial('하')
    expect(a.className).toBe(b.className)
  })

  it('메모가 없으면 "메모 없음"이 흐리게 보인다', async () => {
    const store = makeStore()
    await store.addLink({ url: photoLink('theme', 1), friend: '하늘', memo: '', source: 'share' })
    renderAt('/', store)
    expect(await screen.findByText('메모 없음')).toHaveClass('text-gray-400')
  })

  it('친구 칩은 줄바꿈하지 않고 가로로 밀어서 본다', async () => {
    await homeWithSamples()
    const group = screen.getByRole('group', { name: '친구 고르기' })
    expect(group).toHaveClass('overflow-x-auto')
    expect(group).not.toHaveClass('flex-wrap')
  })

  it('카드에는 링크 주소 글자가 보이지 않고 열기 버튼만 있다', async () => {
    await homeWithSamples()
    expect(document.body.textContent).not.toMatch(/photowidget\.net|contentId|type=/)
    expect(screen.getAllByRole('link', { name: /링크 열기$/ })).toHaveLength(6)
  })

  it('검색 결과가 없으면 쉬운 안내를 보여주고, 모두 보기로 되돌린다', async () => {
    const { user } = await homeWithSamples()
    await user.type(screen.getByLabelText('찾기'), '없는말없는말')
    expect(screen.getByText('찾는 링크가 없어요')).toBeInTheDocument()
    expect(screen.queryAllByRole('listitem')).toHaveLength(0)
    await user.click(screen.getByRole('button', { name: '모두 보기' }))
    expect(cards()).toHaveLength(6)
    expect(screen.getByLabelText('찾기')).toHaveValue('')
  })

  it('지우기를 누르면 먼저 물어보고, 취소하면 그대로 두고, 지우기를 확인하면 지운다', async () => {
    const { store, user } = await homeWithSamples()
    await user.click(screen.getAllByRole('button', { name: '하늘 링크 지우기' })[0])
    const dialog = screen.getByRole('alertdialog', { name: '이 링크를 지울까요?' })
    expect(dialog).toHaveTextContent('되돌릴 수 없어요')
    await user.click(within(dialog).getByRole('button', { name: '취소' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(cards()).toHaveLength(6)
    expect(await store.listLinks()).toHaveLength(6)

    await user.click(screen.getAllByRole('button', { name: '하늘 링크 지우기' })[0])
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: '지우기' }))
    await waitFor(() => expect(cards()).toHaveLength(5))
    expect(await store.listLinks()).toHaveLength(5)
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
  })

  it('고치기로 친구와 메모를 바꿀 수 있다', async () => {
    const { store, user } = await homeWithSamples()
    await user.click(screen.getAllByRole('button', { name: '보리 링크 고치기' })[0])
    const friend = screen.getByLabelText('친구 이름')
    const memo = screen.getByLabelText('메모')
    await user.clear(friend)
    await user.type(friend, '도토리')
    await user.clear(memo)
    await user.type(memo, '바뀐 메모')
    await user.click(screen.getByRole('button', { name: '저장' }))

    expect(await screen.findByText('바뀐 메모')).toBeInTheDocument()
    const saved = await store.listLinks()
    expect(saved.filter((item) => item.friend === '도토리')).toHaveLength(3)
    expect(saved.filter((item) => item.friend === '보리')).toHaveLength(1)
    expect(screen.queryByLabelText('메모')).not.toBeInTheDocument()
  })

  it('고치다가 취소하면 바뀌지 않는다', async () => {
    const { store, user } = await homeWithSamples()
    await user.click(screen.getAllByRole('button', { name: '하늘 링크 고치기' })[0])
    await user.type(screen.getByLabelText('메모'), '추가')
    await user.click(screen.getByRole('button', { name: '취소' }))
    expect((await store.listLinks()).some((item) => item.memo.includes('추가'))).toBe(false)
  })

  it('고르고 있던 친구의 링크를 모두 지우면 전체 목록으로 돌아온다', async () => {
    const { user } = await homeWithSamples()
    await user.click(screen.getByRole('button', { name: '도토리 2' }))
    for (const remaining of [1, 0]) {
      await user.click(screen.getAllByRole('button', { name: '도토리 링크 지우기' })[0])
      await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: '지우기' }))
      // 목록이 새로 읽힐 때까지 기다린 뒤 다음 것을 지운다
      await waitFor(() =>
        expect(screen.queryAllByRole('button', { name: '도토리 링크 지우기' })).toHaveLength(remaining),
      )
    }
    await waitFor(() => expect(cards()).toHaveLength(4))
    expect(screen.getByRole('button', { name: '전체 4' })).toHaveAttribute('aria-pressed', 'true')
  })
})
