import { useState } from 'react'
import ConfirmDialog from '../components/ConfirmDialog'
import PageShell from '../components/PageShell'
import { ErrorView, NoticeView } from '../components/StatusViews'
import { btnDangerOutline, cardClass } from '../components/ui'
import { useLinks } from '../hooks/useLinks'

export default function SettingsPage() {
  const { links, error, reload, clearLinks } = useLinks()
  const [done, setDone] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)

  const clearAll = async () => {
    setConfirmClear(false)
    const cleared = await clearLinks()
    if (cleared !== undefined) setDone(true)
  }

  return (
    <PageShell title="설정" back={{ to: '/', label: '← 링크박스' }}>
      {error && <ErrorView message={error} onRetry={() => void reload()} />}
      {done && <NoticeView>저장한 링크를 모두 지웠어요</NoticeView>}

      <section className={cardClass} aria-labelledby="clear-title">
        <h2 id="clear-title" className="text-lg font-bold">
          전체 삭제
        </h2>
        <p className="mt-1 text-gray-600">저장한 링크를 모두 지워요. 되돌릴 수 없어요.</p>
        <button
          type="button"
          disabled={links.length === 0}
          onClick={() => {
            setDone(false)
            setConfirmClear(true)
          }}
          className={`${btnDangerOutline} mt-3`}
        >
          전체 삭제
        </button>
      </section>

      {confirmClear && (
        <ConfirmDialog
          title="모두 지울까요?"
          message={`저장한 링크 ${links.length}개를 모두 지워요. 되돌릴 수 없어요.`}
          confirmLabel="모두 지우기"
          onConfirm={() => void clearAll()}
          onCancel={() => setConfirmClear(false)}
        />
      )}
    </PageShell>
  )
}
