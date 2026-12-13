import { useState, type ChangeEvent } from 'react'
import ConfirmDialog from '../components/ConfirmDialog'
import PageShell from '../components/PageShell'
import { ErrorView } from '../components/StatusViews'
import { btnDangerOutline, btnPrimary, btnSecondary, cardClass } from '../components/ui'
import { useLinks } from '../hooks/useLinks'
import { downloadTextFile, MAX_BACKUP_BYTES, readFileText } from '../lib/download'
import {
  backupFileName,
  describeSkipReason,
  formatImportSummary,
} from '../lib/messages'
import type { SkippedItem } from '../lib/types'

interface Note {
  text: string
  skipped?: SkippedItem[]
  /** true면 잘 안 된 일 */
  problem?: boolean
}

export default function SettingsPage() {
  const { links, error, reload, clearLinks, importBackup, exportBackup } = useLinks()
  const [note, setNote] = useState<Note | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const saveBackup = async () => {
    const backup = await exportBackup()
    if (!backup) return
    downloadTextFile(backupFileName(Date.now()), JSON.stringify(backup, null, 2))
    setNote({ text: `백업 파일을 저장했어요 (링크 ${backup.items.length}개)` })
  }

  const loadBackup = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target
    const file = input.files?.[0]
    input.value = '' // 같은 파일을 다시 골라도 반응하게
    if (!file) return
    if (file.size > MAX_BACKUP_BYTES) {
      setNote({ text: '파일이 너무 커서 불러올 수 없어요. 링크박스에서 저장한 백업 파일을 골라 주세요.', problem: true })
      return
    }
    const content = await readFileText(file)
    if (content === null) {
      setNote({ text: '파일을 읽을 수 없어요. 다시 골라 주세요.', problem: true })
      return
    }
    const result = await importBackup(content)
    if (!result) return // 저장 공간 문제는 위쪽 오류 상자에 나온다
    if (!result.ok) {
      setNote({
        text:
          result.reason === 'unreadable'
            ? '파일 내용을 읽을 수 없어요. 링크박스에서 저장한 백업 파일이 맞는지 확인해 주세요.'
            : '링크박스에서 저장한 백업 파일이 아니에요. 다른 파일을 골라 주세요.',
        problem: true,
      })
      return
    }
    setNote({
      text: formatImportSummary(result.addedCount, result.duplicateCount, result.skippedCount),
      skipped: result.skipped,
    })
  }

  const clearAll = async () => {
    setConfirmClear(false)
    const done = await clearLinks()
    if (done !== undefined) setNote({ text: '저장한 링크를 모두 지웠어요' })
  }

  return (
    <PageShell title="설정" back={{ to: '/', label: '← 링크박스' }}>
      {error && <ErrorView message={error} onRetry={() => void reload()} />}
      {note && (
        <div role="status" className={`rounded-lg border p-3 ${note.problem ? 'border-red-200 bg-red-50 text-red-900' : 'border-green-200 bg-green-50 text-green-900'}`}>
          <p>{note.text}</p>
          {note.skipped && note.skipped.length > 0 && (
            <ul className="mt-2 list-disc pl-5 text-sm">
              {note.skipped.slice(0, 5).map((item) => (
                <li key={item.index}>
                  {item.index + 1}번째 항목: {describeSkipReason(item.reason)}
                </li>
              ))}
              {note.skipped.length > 5 && <li>그 밖에 {note.skipped.length - 5}개</li>}
            </ul>
          )}
        </div>
      )}

      <section className={cardClass} aria-labelledby="backup-title">
        <h2 id="backup-title" className="text-lg font-bold">
          백업
        </h2>
        <p className="mt-1 text-gray-600">저장한 링크를 파일로 보관하고, 나중에 다시 불러올 수 있어요.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" onClick={() => void saveBackup()} className={btnPrimary}>
            백업 파일 저장
          </button>
          <label className={`${btnSecondary} cursor-pointer has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-indigo-600`}>
            백업 파일 불러오기
            <input
              type="file"
              accept=".json,application/json"
              onChange={(event) => void loadBackup(event)}
              className="sr-only"
            />
          </label>
        </div>
      </section>

      <section className={cardClass} aria-labelledby="clear-title">
        <h2 id="clear-title" className="text-lg font-bold">
          전체 삭제
        </h2>
        <p className="mt-1 text-gray-600">저장한 링크를 모두 지워요. 되돌릴 수 없으니 먼저 백업해 두세요.</p>
        <button
          type="button"
          disabled={links.length === 0}
          onClick={() => setConfirmClear(true)}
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
