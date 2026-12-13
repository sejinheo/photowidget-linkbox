import type { ReactNode } from 'react'
import { btnSecondary } from './ui'

export function LoadingView() {
  return (
    <p role="status" className="rounded-lg bg-gray-50 p-4 text-gray-600">
      불러오는 중이에요…
    </p>
  )
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800">
      <p>{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className={`${btnSecondary} mt-3`}>
          다시 시도
        </button>
      )}
    </div>
  )
}

export function EmptyView({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-dashed border-gray-300 bg-gray-50 p-5 text-center">
      <p className="text-lg font-semibold text-gray-800">{title}</p>
      <div className="mt-2 text-gray-600">{children}</div>
    </section>
  )
}

/** 일이 잘 끝났을 때 알리는 글 */
export function NoticeView({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="rounded-lg border border-green-200 bg-green-50 p-3 text-green-900">
      {children}
    </p>
  )
}
