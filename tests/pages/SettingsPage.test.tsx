import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import { saveLastShare } from '../../src/db/lastShare'
import { sampleLinks } from '../../src/lib/sampleData'
import { DEV_WORDS, makeStore, photoLink, renderAt } from '../helpers'

beforeEach(() => localStorage.clear())
afterEach(() => vi.restoreAllMocks())

const jsonFile = (content: string, name = 'backup.json') =>
  new File([content], name, { type: 'application/json' })

describe('설정 - 샘플 데이터', () => {
  it('샘플 데이터 넣기로 가짜 링크 6개(하늘·보리·도토리, 테마·배경 섞어서)가 들어간다', async () => {
    const { store, user } = renderAt('/settings')
    await user.click(screen.getByRole('button', { name: '샘플 데이터 넣기' }))
    expect(await screen.findByText('샘플 6개를 넣었어요')).toBeInTheDocument()
    const saved = await store.listLinks()
    expect(saved).toHaveLength(6)
    expect(new Set(saved.map((item) => item.friend))).toEqual(new Set(['하늘', '보리', '도토리']))
    expect(new Set(saved.map((item) => item.type))).toEqual(new Set(['theme', 'wallpaper']))
  })

  it('한 번 더 누르면 겹치는 것은 거르고 늘어나지 않는다', async () => {
    const { store, user } = renderAt('/settings')
    await user.click(screen.getByRole('button', { name: '샘플 데이터 넣기' }))
    await screen.findByText('샘플 6개를 넣었어요')
    await user.click(screen.getByRole('button', { name: '샘플 데이터 넣기' }))
    expect(await screen.findByText('샘플은 이미 모두 들어 있어요')).toBeInTheDocument()
    expect(await store.listLinks()).toHaveLength(6)
  })
})

describe('설정 - 백업', () => {
  it('백업 파일 저장은 날짜가 들어간 파일 이름으로 내려받는다', async () => {
    const store = makeStore()
    await store.addLinks(sampleLinks(Date.now()))
    const createObjectURL = vi.fn(() => 'blob:fake')
    const revokeObjectURL = vi.fn()
    Object.assign(URL, { createObjectURL, revokeObjectURL })
    const names: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download)
    })

    const { user } = renderAt('/settings', store)
    await user.click(screen.getByRole('button', { name: '백업 파일 저장' }))
    expect(await screen.findByText('백업 파일을 저장했어요 (링크 6개)')).toBeInTheDocument()
    expect(names).toHaveLength(1)
    expect(names[0]).toMatch(/^photowidget-linkbox-backup-\d{8}\.json$/)
    expect(createObjectURL).toHaveBeenCalledTimes(1)
  })

  it('백업 파일을 불러오면 "N개 추가, M개는 이미 있었어요, K개는 건너뛰었어요"로 알려 준다', async () => {
    const source = makeStore()
    await source.addLinks(sampleLinks(Date.now()).slice(0, 3))
    const backup = await source.exportBackup()
    const broken = [...backup.items, 'ㅇㅇ'] // 4번째는 망가진 항목

    const store = makeStore()
    await store.addLink({ url: backup.items[0].url, friend: '도토리', memo: '원래 있던 것', source: 'manual' })
    const { user } = renderAt('/settings', store)
    await user.upload(
      screen.getByLabelText('백업 파일 불러오기'),
      jsonFile(JSON.stringify({ ...backup, items: broken })),
    )

    expect(await screen.findByText('2개 추가, 1개는 이미 있었어요, 1개는 건너뛰었어요')).toBeInTheDocument()
    expect(screen.getByText('4번째 항목: 내용이 올바르지 않아요')).toBeInTheDocument()
    const saved = await store.listLinks()
    expect(saved).toHaveLength(3)
    // 이미 있던 항목은 그대로
    expect(saved.find((item) => item.url === backup.items[0].url)).toMatchObject({ friend: '도토리', memo: '원래 있던 것' })
  })

  it('겹치는 것도 건너뛴 것도 없으면 "N개 추가했어요"', async () => {
    const source = makeStore()
    await source.addLinks(sampleLinks(Date.now()).slice(0, 2))
    const backup = await source.exportBackup()
    const { user } = renderAt('/settings')
    await user.upload(screen.getByLabelText('백업 파일 불러오기'), jsonFile(JSON.stringify(backup)))
    expect(await screen.findByText('2개 추가했어요')).toBeInTheDocument()
  })

  it('이상한 파일을 골라도 앱이 멈추지 않고 이유를 쉬운 말로 알려 준다', async () => {
    const { store, user } = renderAt('/settings')
    const input = screen.getByLabelText('백업 파일 불러오기')

    await user.upload(input, jsonFile('이건 백업이 아니에요 {{{'))
    expect(await screen.findByText(/파일 내용을 읽을 수 없어요/)).toBeInTheDocument()

    await user.upload(input, jsonFile(JSON.stringify({ hello: 'world' }), 'other.json'))
    expect(await screen.findByText(/백업 파일이 아니에요/)).toBeInTheDocument()

    await user.upload(input, jsonFile(JSON.stringify([1, 2, 3]), 'list.json'))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('백업 파일이 아니에요'))

    expect(screen.getByRole('heading', { name: '설정' })).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(DEV_WORDS)
    expect(await store.listLinks()).toEqual([])
  })

  it('너무 큰 파일은 읽지 않고 알려 준다', async () => {
    const { user } = renderAt('/settings')
    const big = jsonFile('{}')
    Object.defineProperty(big, 'size', { value: 6 * 1024 * 1024 })
    await user.upload(screen.getByLabelText('백업 파일 불러오기'), big)
    expect(await screen.findByText(/파일이 너무 커서 불러올 수 없어요/)).toBeInTheDocument()
  })
})

describe('설정 - 마지막으로 받은 내용', () => {
  it('받은 적이 없으면 없다고 알려 준다', () => {
    renderAt('/settings')
    expect(screen.getByText('아직 받은 내용이 없어요.')).toBeInTheDocument()
  })

  it('마지막으로 받은 제목·내용·주소 원본을 그대로 보여준다', () => {
    saveLastShare({ title: '', text: `안녕 ${photoLink('theme', 870)}`, url: '' }, Date.UTC(2026, 11, 13, 3))
    renderAt('/settings')
    const section = screen.getByRole('region', { name: '마지막으로 받은 내용' })
    expect(within(section).getByText(`안녕 ${photoLink('theme', 870)}`)).toBeInTheDocument()
    expect(within(section).getAllByText('비어 있어요')).toHaveLength(2) // 제목, 주소
    expect(within(section).getByText(/^\d{4}년 \d{1,2}월 \d{1,2}일에 받았어요$/)).toBeInTheDocument()
  })
})

describe('설정 - 전체 삭제', () => {
  it('저장한 링크가 없으면 전체 삭제를 누를 수 없다', () => {
    renderAt('/settings')
    expect(screen.getByRole('button', { name: '전체 삭제' })).toBeDisabled()
  })

  it('먼저 물어보고, 취소하면 그대로 두고, 확인하면 모두 지운다', async () => {
    const store = makeStore()
    await store.addLinks(sampleLinks(Date.now()))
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
