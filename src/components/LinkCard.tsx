import { useState } from 'react'
import type { LinkItem, LinkPatch } from '../lib/types'
import { friendColorIndex, friendInitial, kindLabel } from '../lib/display'
import { formatSavedDate, openableUrl } from '../lib/messages'
import FriendPicker from './FriendPicker'
import { btnPrimary, btnSecondary, cardClass, inputClass, labelClass } from './ui'

// 이름 동그라미 색(같은 친구는 늘 같은 색). Tailwind가 찾을 수 있게 글자 그대로 적는다.
const AVATAR_COLORS = [
  'bg-indigo-100 text-indigo-700',
  'bg-rose-100 text-rose-700',
  'bg-amber-100 text-amber-800',
  'bg-emerald-100 text-emerald-700',
  'bg-sky-100 text-sky-700',
  'bg-violet-100 text-violet-700',
]

const smallAction =
  'inline-flex min-h-11 items-center px-3 text-sm focus-visible:outline-2 focus-visible:outline-indigo-600'

interface Props {
  item: LinkItem
  friends: readonly string[]
  /** 고치기. 성공하면 true */
  onUpdate: (id: string, patch: LinkPatch) => Promise<boolean>
  onAskDelete: (item: LinkItem) => void
}

export default function LinkCard({ item, friends, onUpdate, onAskDelete }: Props) {
  const [editing, setEditing] = useState(false)
  const [friend, setFriend] = useState(item.friend)
  const [memo, setMemo] = useState(item.memo)
  const [busy, setBusy] = useState(false)

  const href = openableUrl(item.url)
  const owner = item.friend.trim() === '' ? '이름 없음' : item.friend

  const startEdit = () => {
    setFriend(item.friend)
    setMemo(item.memo)
    setEditing(true)
  }

  const save = async () => {
    setBusy(true)
    const ok = await onUpdate(item.id, { friend: friend.trim(), memo: memo.trim() })
    setBusy(false)
    if (ok) setEditing(false)
  }

  if (editing) {
    return (
      <li className={cardClass}>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            void save()
          }}
          className="space-y-3"
        >
          <FriendPicker id={`friend-${item.id}`} value={friend} friends={friends} onChange={setFriend} />
          <div>
            <label htmlFor={`memo-${item.id}`} className={labelClass}>
              메모
            </label>
            <input
              id={`memo-${item.id}`}
              type="text"
              value={memo}
              onChange={(event) => setMemo(event.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={busy} className={btnPrimary}>
              저장
            </button>
            <button type="button" onClick={() => setEditing(false)} className={btnSecondary}>
              취소
            </button>
          </div>
        </form>
      </li>
    )
  }

  const hasMemo = item.memo.trim() !== ''

  return (
    <li className="min-w-0 rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="flex items-center gap-3 px-3 pt-3">
        <span
          data-testid="friend-initial"
          aria-hidden="true"
          className={`flex size-10 shrink-0 items-center justify-center rounded-full text-base font-bold ${AVATAR_COLORS[friendColorIndex(item.friend, AVATAR_COLORS.length)]}`}
        >
          {friendInitial(item.friend)}
        </span>
        <div className="min-w-0 flex-1">
          <p className={`line-clamp-2 text-base font-semibold leading-snug ${hasMemo ? 'text-gray-900' : 'text-gray-400'}`}>
            {hasMemo ? item.memo : '메모 없음'}
          </p>
          <p className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-gray-500">
            <span
              data-testid="kind-badge"
              className="shrink-0 rounded-full bg-gray-100 px-1.5 py-0.5 font-medium text-gray-700"
            >
              {kindLabel(item.type)}
            </span>
            <span className="min-w-0 truncate">{owner}</span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">{formatSavedDate(item.createdAt)}</span>
          </p>
        </div>
        {href && (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${owner} 링크 열기`}
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            열기
          </a>
        )}
      </div>
      <div className="mt-1 flex justify-end border-t border-gray-100 px-1">
        <button
          type="button"
          onClick={startEdit}
          aria-label={`${owner} 링크 고치기`}
          className={`${smallAction} text-gray-600 hover:text-gray-900`}
        >
          고치기
        </button>
        <button
          type="button"
          onClick={() => onAskDelete(item)}
          aria-label={`${owner} 링크 지우기`}
          className={`${smallAction} text-red-700 hover:text-red-900`}
        >
          지우기
        </button>
      </div>
    </li>
  )
}
