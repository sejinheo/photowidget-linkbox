import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { btnLink } from './ui'

interface Props {
  title: string
  /** 있으면 제목 위에 돌아가는 링크를 보여준다 */
  back?: { to: string; label: string }
  /** 제목 오른쪽에 둘 것(예: 설정 링크) */
  action?: ReactNode
  /** 여백을 줄여 촘촘하게(홈) */
  dense?: boolean
  children: ReactNode
}

/** 모든 화면의 바깥 틀: 390px 폭 기준, 가로로 넘치지 않게 한다. */
export default function PageShell({ title, back, action, dense = false, children }: Props) {
  return (
    <main className={`mx-auto min-h-screen w-full min-w-0 max-w-md overflow-x-hidden px-4 ${dense ? 'py-2' : 'py-4'}`}>
      {back && (
        <Link to={back.to} className={`${btnLink} -ml-3`}>
          {back.label}
        </Link>
      )}
      <header className="flex items-center justify-between gap-3">
        <h1 className={`min-w-0 font-bold ${dense ? 'text-xl' : 'text-2xl'}`}>{title}</h1>
        {action}
      </header>
      <div className={dense ? 'mt-2 space-y-2' : 'mt-4 space-y-4'}>{children}</div>
    </main>
  )
}
