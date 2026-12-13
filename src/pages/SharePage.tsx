import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import FriendPicker from '../components/FriendPicker'
import PageShell from '../components/PageShell'
import { EmptyView, ErrorView, NoticeView } from '../components/StatusViews'
import { btnPrimary, btnSecondary, cardClass, inputClass, labelClass } from '../components/ui'
import { saveLastShare } from '../db/lastShare'
import { useLinks } from '../hooks/useLinks'
import { dedupKey, extractPhotoWidgetLinks } from '../lib/links'
import { formatAddSummary } from '../lib/messages'

/** 붙여넣은 글에서 링크를 못 찾았을 때, 이유를 쉬운 말로 알려 준다. */
function explainNoLink(pasted: string): string {
  if (/https?:\/\//i.test(pasted)) {
    return '포토위젯 링크가 아닌 것 같아요. 포토위젯 앱의 공유 버튼으로 만든 링크를 붙여넣어 주세요.'
  }
  return '링크가 보이지 않아요. 포토위젯 앱에서 공유한 글을 통째로 붙여넣어 주세요.'
}

function ReceivedBox({ label, value }: { label: string; value: string }) {
  if (value.trim() === '') return null
  return (
    <div>
      <h3 className="text-sm font-semibold text-gray-600">{label}</h3>
      <p className="mt-1 whitespace-pre-wrap">{value}</p>
    </div>
  )
}

export default function SharePage() {
  const [params] = useSearchParams()
  const title = params.get('title') ?? ''
  const text = params.get('text') ?? ''
  const url = params.get('url') ?? ''
  const nothingReceived = [title, text, url].every((value) => value.trim() === '')

  const { links, friends, loading, error, reload, addLinks } = useLinks()
  const [pasted, setPasted] = useState('')
  const [friend, setFriend] = useState('')
  const [memo, setMemo] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState<{ added: number; duplicate: number } | null>(null)

  // 받은 세 칸을 설정 화면에서 볼 수 있게 마지막 것 하나만 보관한다.
  useEffect(() => {
    if (!nothingReceived) saveLastShare({ title, text, url })
  }, [title, text, url, nothingReceived])

  // 제목·내용·주소를 한 글로 합쳐 세 곳을 모두 찾는다.
  const received = [title, text, url].filter((value) => value.trim() !== '').join('\n')
  const fromShare = useMemo(() => extractPhotoWidgetLinks(received), [received])
  const fromPaste = useMemo(() => extractPhotoWidgetLinks(pasted), [pasted])
  const useReceived = fromShare.length > 0
  const candidates = useReceived ? fromShare : fromPaste

  const items = candidates.map((link) => ({
    link,
    existing: links.find((saved) => saved.key === dedupKey(link)),
  }))
  const newCount = items.filter((item) => !item.existing).length
  const existingCount = items.length - newCount

  const save = async () => {
    if (friend.trim() === '') {
      setFormError('친구 이름을 적거나 골라 주세요.')
      return
    }
    setFormError(null)
    setSaving(true)
    const rawText = useReceived ? received : pasted
    const outcome = await addLinks(
      candidates.map((link) => ({
        url: link,
        friend: friend.trim(),
        memo: memo.trim(),
        rawText,
        source: useReceived ? ('share' as const) : ('manual' as const),
      })),
    )
    setSaving(false)
    if (outcome) setResult({ added: outcome.addedCount, duplicate: outcome.duplicateCount })
  }

  const home = (
    <Link to="/" className={btnSecondary}>
      목록 보기
    </Link>
  )

  let body
  if (nothingReceived) {
    body = (
      <>
        <EmptyView title="받은 링크가 없어요">
          <p>포토위젯에서 공유 버튼을 누르고 &lsquo;링크박스&rsquo;를 골라 주세요.</p>
        </EmptyView>
        <Link to="/" className={btnSecondary}>
          처음 화면으로
        </Link>
      </>
    )
  } else if (result) {
    body = (
      <>
        <NoticeView>{formatAddSummary(result.added, result.duplicate)}</NoticeView>
        {home}
      </>
    )
  } else {
    body = (
      <>
        {error && <ErrorView message={error} onRetry={() => void reload()} />}

        {!useReceived && (
          <section className={cardClass}>
            <h2 className="font-semibold">받은 내용</h2>
            <p className="mt-1 text-gray-700">포토위젯 링크를 찾지 못했어요. 받은 내용은 아래와 같아요.</p>
            <div className="mt-3 space-y-3 rounded-lg bg-gray-50 p-3">
              <ReceivedBox label="제목" value={title} />
              <ReceivedBox label="내용" value={text} />
              <ReceivedBox label="주소" value={url} />
            </div>
            <div className="mt-4">
              <label htmlFor="paste" className={labelClass}>
                링크를 직접 붙여넣기
              </label>
              <textarea
                id="paste"
                value={pasted}
                onChange={(event) => setPasted(event.target.value)}
                rows={3}
                className={inputClass}
              />
              {pasted.trim() !== '' && fromPaste.length === 0 && (
                <p role="alert" className="mt-2 text-red-700">
                  {explainNoLink(pasted)}
                </p>
              )}
            </div>
          </section>
        )}

        {items.length > 0 && (
          <section className={cardClass} aria-label="찾은 링크">
            <p className="font-semibold">링크 {items.length}개를 찾았어요</p>
            {existingCount > 0 && newCount > 0 && (
              <p className="mt-1 text-gray-700">그중 {existingCount}개는 이미 저장되어 있어요.</p>
            )}
            <ul className="mt-2 space-y-2">
              {items.map(({ link, existing }) => (
                <li key={link} className="rounded-lg bg-gray-50 p-3 text-sm">
                  <p>{link}</p>
                  {existing && (
                    <p className="mt-1 font-semibold text-amber-800">
                      이미 저장했어요
                      <span className="block font-normal">
                        친구: {existing.friend.trim() === '' ? '이름 없음' : existing.friend}
                      </span>
                      {existing.memo.trim() !== '' && (
                        <span className="block font-normal">메모: {existing.memo}</span>
                      )}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {items.length > 0 && newCount > 0 && (
          <form
            className="space-y-4"
            onSubmit={(event) => {
              event.preventDefault()
              void save()
            }}
          >
            <FriendPicker id="friend" value={friend} friends={friends} onChange={setFriend} />
            <div>
              <label htmlFor="memo" className={labelClass}>
                메모 (없어도 돼요)
              </label>
              <input
                id="memo"
                type="text"
                value={memo}
                onChange={(event) => setMemo(event.target.value)}
                placeholder="예: 여름 바다 느낌"
                className={inputClass}
              />
            </div>
            {formError && (
              <p role="alert" className="text-red-700">
                {formError}
              </p>
            )}
            <button type="submit" disabled={saving || loading} className={`${btnPrimary} w-full`}>
              저장
            </button>
          </form>
        )}

        {items.length > 0 && newCount === 0 && (
          <>
            <NoticeView>{formatAddSummary(0, items.length)}</NoticeView>
            {home}
          </>
        )}
      </>
    )
  }

  return (
    <PageShell title="링크 저장" back={{ to: '/', label: '← 링크박스' }}>
      {body}
    </PageShell>
  )
}
