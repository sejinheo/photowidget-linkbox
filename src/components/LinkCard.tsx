import { useState } from 'react'
import type { LinkItem, LinkPatch } from '../lib/types'
import { formatSavedDate, openableUrl } from '../lib/messages'
import FriendPicker from './FriendPicker'
import { btnDangerOutline, btnPrimary, btnSecondary, cardClass, inputClass, labelClass } from './ui'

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

  return (
    <li className={cardClass}>
      <p className="text-lg font-bold">{owner}</p>
      {item.memo.trim() !== '' && <p className="mt-1 text-gray-800">{item.memo}</p>}
      <p className="mt-2 text-sm text-gray-500">{item.url}</p>
      <p className="mt-1 text-sm text-gray-500">{formatSavedDate(item.createdAt)}에 저장</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {href && (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${owner} 링크 열기`}
            className={btnPrimary}
          >
            열기
          </a>
        )}
        <button type="button" onClick={startEdit} aria-label={`${owner} 링크 고치기`} className={btnSecondary}>
          고치기
        </button>
        <button
          type="button"
          onClick={() => onAskDelete(item)}
          aria-label={`${owner} 링크 지우기`}
          className={btnDangerOutline}
        >
          지우기
        </button>
      </div>
    </li>
  )
}
