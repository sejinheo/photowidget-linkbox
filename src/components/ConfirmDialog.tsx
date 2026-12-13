import type { KeyboardEvent } from 'react'
import { btnDanger, btnSecondary } from './ui'

interface Props {
  title: string
  message: string
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}

/** "정말 할까요?" 확인 창. 처음에는 안전한 쪽(취소)에 초점을 둔다. */
export default function ConfirmDialog({ title, message, confirmLabel, onConfirm, onCancel }: Props) {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') onCancel()
  }
  return (
    <div
      className="fixed inset-0 z-10 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      onKeyDown={onKeyDown}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        className="w-full max-w-sm rounded-xl bg-white p-5 shadow-lg"
      >
        <h2 id="confirm-title" className="text-lg font-bold">
          {title}
        </h2>
        <p id="confirm-message" className="mt-2 text-gray-700">
          {message}
        </p>
        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button type="button" autoFocus onClick={onCancel} className={btnSecondary}>
            취소
          </button>
          <button type="button" onClick={onConfirm} className={btnDanger}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
