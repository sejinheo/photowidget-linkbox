import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { loadLastShare } from '../../src/db/lastShare'
import { DEV_WORDS, makeStore, photoLink, renderAt } from '../helpers'

const L870 = photoLink('theme', 870)
const L535 = photoLink('wallpaper', 535)
const L901 = photoLink('theme', 901)

const shareText = (text: string) => `/share?text=${encodeURIComponent(text)}`

beforeEach(() => localStorage.clear())

describe('/share - 링크 저장', () => {
  it('/share?text=안녕 https://…%26contentId=870 으로 열면 링크 1개를 찾는다', async () => {
    renderAt('/share?text=안녕%20https://photowidget.net/open/preview/?type=theme%26contentId=870')
    expect(await screen.findByText('링크 1개를 찾았어요')).toBeInTheDocument()
    expect(screen.getByRole('region', { name: '찾은 링크' })).toHaveTextContent(L870)
  })

  it('열기만 하고 저장 버튼을 누르지 않으면 저장하지 않는다', async () => {
    const { store } = renderAt(shareText(`안녕 ${L870}`))
    await screen.findByText('링크 1개를 찾았어요')
    expect(await store.listLinks()).toEqual([])
  })

  it('친구와 메모를 적고 저장하면 저장되고 성공 문구와 목록 보기 링크가 나온다', async () => {
    const { store, user } = renderAt(shareText(`안녕 ${L870}`))
    await screen.findByText('링크 1개를 찾았어요')
    await user.type(screen.getByLabelText('친구 이름'), '하늘')
    await user.type(screen.getByLabelText('메모 (없어도 돼요)'), '봄 느낌')
    await user.click(screen.getByRole('button', { name: '저장' }))

    expect(await screen.findByText('저장했어요')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '목록 보기' })).toHaveAttribute('href', '/')
    const saved = await store.listLinks()
    expect(saved).toHaveLength(1)
    expect(saved[0]).toMatchObject({ url: L870, friend: '하늘', memo: '봄 느낌', source: 'share' })
  })

  it('메모는 비워도 저장된다', async () => {
    const { store, user } = renderAt(shareText(L870))
    await screen.findByText('링크 1개를 찾았어요')
    await user.type(screen.getByLabelText('친구 이름'), '보리')
    await user.click(screen.getByRole('button', { name: '저장' }))
    await screen.findByText('저장했어요')
    expect((await store.listLinks())[0]).toMatchObject({ friend: '보리', memo: '' })
  })

  it('친구 이름이 비어 있으면 저장하지 않고 쉬운 말로 알려 준다', async () => {
    const { store, user } = renderAt(shareText(L870))
    await screen.findByText('링크 1개를 찾았어요')
    await waitFor(() => expect(screen.getByRole('button', { name: '저장' })).toBeEnabled())
    await user.click(screen.getByRole('button', { name: '저장' }))
    expect(screen.getByRole('alert')).toHaveTextContent('친구 이름을 적거나 골라 주세요')
    expect(await store.listLinks()).toEqual([])
  })

  it('이미 저장한 친구는 칩으로 보이고, 누르면 이름이 채워진다', async () => {
    const store = makeStore()
    await store.addLink({ url: L535, friend: '하늘', source: 'manual' })
    await store.addLink({ url: L901, friend: '보리', source: 'manual' })
    const { user } = renderAt(shareText(L870), store)
    const chips = await screen.findByRole('group', { name: '저장한 친구' })
    const chipButtons = within(chips).getAllByRole('button')
    expect(chipButtons.map((button) => button.textContent)).toEqual(['보리', '하늘']) // 가나다 순
    await user.click(screen.getByRole('button', { name: '하늘' }))
    expect(screen.getByLabelText('친구 이름')).toHaveValue('하늘')
    expect(screen.getByRole('button', { name: '하늘' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('이미 저장한 링크는 "이미 저장했어요"와 기존 친구·메모를 보여주고 다시 저장하지 않는다', async () => {
    const store = makeStore()
    await store.addLink({ url: L870, friend: '하늘', memo: '봄 느낌', source: 'share' })
    renderAt(shareText(`또 왔어요 ${L870}`), store)
    const found = await screen.findByRole('region', { name: '찾은 링크' })
    await waitFor(() => expect(within(found).getByText('이미 저장했어요')).toBeInTheDocument())
    expect(within(found).getByText('친구: 하늘')).toBeInTheDocument()
    expect(within(found).getByText('메모: 봄 느낌')).toBeInTheDocument()
    // 아래쪽에도 "이미 저장했어요" 안내가 나온다
    expect(screen.getByRole('status')).toHaveTextContent('이미 저장했어요')
    expect(screen.queryByRole('button', { name: '저장' })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: '목록 보기' })).toBeInTheDocument()
    expect(await store.listLinks()).toHaveLength(1)
  })

  it('링크가 여러 개면 개수를 보여주고, 같은 친구·메모로 모두 저장하며 "N개 저장, M개는 이미 있었어요"로 알려 준다', async () => {
    const store = makeStore()
    await store.addLink({ url: L535, friend: '도토리', memo: '원래 있던 것', source: 'manual' })
    const { user } = renderAt(shareText(`셋 다 봐요\n${L870}\n${L535}\n${L901}`), store)
    expect(await screen.findByText('링크 3개를 찾았어요')).toBeInTheDocument()
    expect(await screen.findByText('그중 1개는 이미 저장되어 있어요.')).toBeInTheDocument()

    await user.type(screen.getByLabelText('친구 이름'), '하늘')
    await user.type(screen.getByLabelText('메모 (없어도 돼요)'), '같이 볼 것')
    await user.click(screen.getByRole('button', { name: '저장' }))

    expect(await screen.findByText('2개 저장, 1개는 이미 있었어요')).toBeInTheDocument()
    const all = await store.listLinks()
    expect(all).toHaveLength(3)
    const added = all.filter((item) => item.friend === '하늘')
    expect(added).toHaveLength(2)
    expect(added.every((item) => item.memo === '같이 볼 것')).toBe(true)
    // 원래 있던 것은 바뀌지 않는다
    expect(all.find((item) => item.url === L535)).toMatchObject({ friend: '도토리', memo: '원래 있던 것' })
  })

  it('링크가 없으면 받은 글을 그대로 보여주고 직접 붙여넣는 칸을 준다', async () => {
    renderAt(shareText('링크 없이 글만 왔어요'))
    expect(screen.getByText('링크 없이 글만 왔어요')).toBeInTheDocument()
    expect(screen.getByText('포토위젯 링크를 찾지 못했어요. 받은 내용은 아래와 같아요.')).toBeInTheDocument()
    expect(screen.getByLabelText('링크를 직접 붙여넣기')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '저장' })).not.toBeInTheDocument()
  })

  it('붙여넣은 글이 포토위젯 링크가 아니면 이유를 쉬운 말로 알려 준다', async () => {
    const { user } = renderAt(shareText('링크 없이 글만 왔어요'))
    await user.click(screen.getByLabelText('링크를 직접 붙여넣기'))
    await user.paste('https://example.com/abc')
    expect(screen.getByRole('alert')).toHaveTextContent('포토위젯 링크가 아닌 것 같아요')
    expect(screen.queryByRole('button', { name: '저장' })).not.toBeInTheDocument()

    await user.clear(screen.getByLabelText('링크를 직접 붙여넣기'))
    await user.paste('그냥 글자예요')
    expect(screen.getByRole('alert')).toHaveTextContent('링크가 보이지 않아요')
  })

  it('붙여넣은 글에 포토위젯 링크가 있으면 그대로 저장할 수 있다', async () => {
    const { store, user } = renderAt(shareText('링크 없이 글만 왔어요'))
    await user.click(screen.getByLabelText('링크를 직접 붙여넣기'))
    await user.paste(`이거요 ${L901}`)
    expect(await screen.findByText('링크 1개를 찾았어요')).toBeInTheDocument()
    await user.type(screen.getByLabelText('친구 이름'), '도토리')
    await user.click(screen.getByRole('button', { name: '저장' }))
    await screen.findByText('저장했어요')
    expect((await store.listLinks())[0]).toMatchObject({ url: L901, friend: '도토리', source: 'manual' })
  })

  it('공유 없이 바로 열면 안내와 처음 화면 링크만 보인다', () => {
    renderAt('/share')
    expect(screen.getByText('받은 링크가 없어요')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '처음 화면으로' })).toHaveAttribute('href', '/')
    expect(screen.queryByRole('button', { name: '저장' })).not.toBeInTheDocument()
  })

  it('받은 제목·내용·주소를 마지막 것 하나만 보관한다(친구 이름 같은 것은 넣지 않는다)', async () => {
    const { user } = renderAt(
      `/share?title=${encodeURIComponent('하늘의 꾸미기')}&text=${encodeURIComponent('보리야 봐')}&url=${encodeURIComponent(L870)}`,
    )
    await screen.findByText('링크 1개를 찾았어요')
    await user.type(screen.getByLabelText('친구 이름'), '도토리')
    const kept = loadLastShare()
    expect(kept).toMatchObject({ title: '하늘의 꾸미기', text: '보리야 봐', url: L870 })
    expect(Object.keys(kept!).sort()).toEqual(['receivedAt', 'text', 'title', 'url'])
    expect(JSON.stringify(kept)).not.toContain('도토리')
  })

  it('제목·내용·주소 어디에 링크가 있어도 찾는다', async () => {
    renderAt(`/share?title=${encodeURIComponent('제목')}&url=${encodeURIComponent(L870)}`)
    expect(await screen.findByText('링크 1개를 찾았어요')).toBeInTheDocument()
  })

  it('저장 중 저장소 오류가 나면 성공이라고 하지 않고 쉬운 말로 알려 준다', async () => {
    const store = makeStore()
    vi.spyOn(store, 'addLinks').mockRejectedValue(new DOMException('full', 'QuotaExceededError'))
    const { user } = renderAt(shareText(L870), store)
    await screen.findByText('링크 1개를 찾았어요')
    await user.type(screen.getByLabelText('친구 이름'), '하늘')
    await user.click(screen.getByRole('button', { name: '저장' }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('저장 공간이 가득 찼어요')
    expect(alert.textContent).not.toMatch(DEV_WORDS)
    expect(screen.queryByText('저장했어요')).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: '저장' })).toBeEnabled())
  })
})
