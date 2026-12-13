import { describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import App from '../../src/App'

const LINK = 'https://photowidget.net/open/preview/?type=theme&contentId=870'

function openShare(search: string) {
  return render(
    <MemoryRouter initialEntries={[`/share${search}`]}>
      <App />
    </MemoryRouter>,
  )
}

function foundLinks() {
  return screen.getByRole('region', { name: '찾은 링크' })
}

describe('/share 임시 화면', () => {
  it('/share?text=안녕 https://...%26contentId=870 으로 열면 링크가 1개 뽑힌다', () => {
    openShare(
      '?text=안녕%20https://photowidget.net/open/preview/?type=theme%26contentId=870',
    )
    const box = foundLinks()
    expect(within(box).getByText('찾은 링크 1개')).toBeInTheDocument()
    expect(within(box).getAllByRole('listitem')).toHaveLength(1)
    expect(within(box).getByRole('listitem')).toHaveTextContent(LINK)
    // 받은 내용 원문도 그대로 보인다
    expect(screen.getByText(`안녕 ${LINK}`)).toBeInTheDocument()
  })

  it('제목·내용·주소 세 값을 각각 그대로 보여준다', () => {
    openShare(
      `?title=${encodeURIComponent('하늘의 꾸미기')}&text=${encodeURIComponent('보리야 이거 봐')}&url=${encodeURIComponent(LINK)}`,
    )
    expect(screen.getByText('하늘의 꾸미기')).toBeInTheDocument()
    expect(screen.getByText('보리야 이거 봐')).toBeInTheDocument()
    // 주소 칸 원문과, 찾은 링크 목록 두 곳에 나온다
    expect(screen.getAllByText(LINK)).toHaveLength(2)
  })

  it('주소 칸에만 링크가 있어도 뽑는다', () => {
    openShare(`?url=${encodeURIComponent(LINK)}`)
    expect(within(foundLinks()).getByText('찾은 링크 1개')).toBeInTheDocument()
  })

  it('제목 칸에만 링크가 있어도 뽑는다', () => {
    openShare(`?title=${encodeURIComponent(`도토리의 꾸미기 ${LINK}`)}`)
    expect(within(foundLinks()).getByText('찾은 링크 1개')).toBeInTheDocument()
  })

  it('링크를 하나도 못 뽑아도 받은 값 원문은 보인다', () => {
    openShare(
      `?title=${encodeURIComponent('점심 뭐 먹지')}&text=${encodeURIComponent('https://example.com/a')}`,
    )
    expect(
      within(foundLinks()).getByText('찾은 링크 0개'),
    ).toBeInTheDocument()
    expect(
      within(foundLinks()).getByText(/링크를 찾지 못했어요/),
    ).toBeInTheDocument()
    expect(screen.getByText('점심 뭐 먹지')).toBeInTheDocument()
    expect(screen.getByText('https://example.com/a')).toBeInTheDocument()
  })

  it('값이 하나도 없이 열리면 안내 문구를 보여준다', () => {
    openShare('')
    expect(
      screen.getByText('공유로 열면 여기에 받은 값이 보입니다'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: '찾은 링크' })).toBeNull()
  })

  it('화면 글에 개발 용어를 쓰지 않는다', () => {
    openShare(`?text=${encodeURIComponent(LINK)}`)
    const body = document.body.textContent ?? ''
    for (const word of ['JSON', '파싱', 'IndexedDB', 'title', 'text', 'url']) {
      expect(body).not.toContain(word)
    }
  })
})
