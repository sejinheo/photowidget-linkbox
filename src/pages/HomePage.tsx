import { useState } from 'react'
import { Link } from 'react-router'
import ConfirmDialog from '../components/ConfirmDialog'
import LinkCard from '../components/LinkCard'
import PageShell from '../components/PageShell'
import { EmptyView, ErrorView, LoadingView } from '../components/StatusViews'
import { btnSecondary, chipOff, chipOn, inputClass, labelClass } from '../components/ui'
import { useLinks } from '../hooks/useLinks'
import { countByFriend, countWithoutFriend, filterLinks, type FriendFilter } from '../lib/search'
import type { LinkItem, LinkPatch } from '../lib/types'

export default function HomePage() {
  const { links, friends, loading, error, reload, updateLink, deleteLink } = useLinks()
  const [filter, setFilter] = useState<FriendFilter>({ kind: 'all' })
  const [query, setQuery] = useState('')
  const [deleting, setDeleting] = useState<LinkItem | null>(null)

  const counts = countByFriend(links)
  const noNameCount = countWithoutFriend(links)

  // 고르고 있던 친구가 사라졌으면(이름을 바꾸거나 지움) 전체로 본다.
  const activeFilter: FriendFilter =
    (filter.kind === 'friend' && !friends.includes(filter.name)) ||
    (filter.kind === 'none' && noNameCount === 0)
      ? { kind: 'all' }
      : filter

  const shown = filterLinks(links, activeFilter, query)
  const isFiltering = activeFilter.kind !== 'all' || query.trim() !== ''

  const update = async (id: string, patch: LinkPatch): Promise<boolean> => {
    const result = await updateLink(id, patch)
    return result !== undefined
  }

  const confirmDelete = async () => {
    if (!deleting) return
    const target = deleting
    setDeleting(null)
    await deleteLink(target.id)
  }

  const resetFilter = () => {
    setFilter({ kind: 'all' })
    setQuery('')
  }

  const settingsLink = (
    <Link to="/settings" className={btnSecondary}>
      설정
    </Link>
  )

  let body
  if (loading) {
    body = <LoadingView />
  } else if (error) {
    body = <ErrorView message={error} onRetry={() => void reload()} />
  } else if (links.length === 0) {
    body = (
      <EmptyView title="아직 저장한 링크가 없어요">
        <p>포토위젯에서 공유 버튼을 누르고 &lsquo;링크박스&rsquo;를 고르면 여기에 모여요.</p>
      </EmptyView>
    )
  } else {
    body = (
      <>
        <div>
          <label htmlFor="search" className={labelClass}>
            찾기
          </label>
          <input
            id="search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="친구, 메모, 링크로 찾기"
            className={inputClass}
          />
        </div>

        <div role="group" aria-label="친구 고르기" className="flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={activeFilter.kind === 'all'}
            onClick={() => setFilter({ kind: 'all' })}
            className={activeFilter.kind === 'all' ? chipOn : chipOff}
          >
            전체 {links.length}
          </button>
          {counts.map(({ name, count }) => {
            const on = activeFilter.kind === 'friend' && activeFilter.name === name
            return (
              <button
                key={name}
                type="button"
                aria-pressed={on}
                onClick={() => setFilter({ kind: 'friend', name })}
                className={on ? chipOn : chipOff}
              >
                {name} {count}
              </button>
            )
          })}
          {noNameCount > 0 && (
            <button
              type="button"
              aria-pressed={activeFilter.kind === 'none'}
              onClick={() => setFilter({ kind: 'none' })}
              className={activeFilter.kind === 'none' ? chipOn : chipOff}
            >
              이름 없음 {noNameCount}
            </button>
          )}
        </div>

        {shown.length === 0 ? (
          <EmptyView title="찾는 링크가 없어요">
            <p>다른 말로 찾아보거나, 친구 고르기를 풀어 보세요.</p>
            {isFiltering && (
              <button type="button" onClick={resetFilter} className={`${btnSecondary} mt-3`}>
                모두 보기
              </button>
            )}
          </EmptyView>
        ) : (
          <>
            <p className="text-sm text-gray-600">링크 {shown.length}개</p>
            <ul className="space-y-3">
              {shown.map((item) => (
                <LinkCard
                  key={item.id}
                  item={item}
                  friends={friends}
                  onUpdate={update}
                  onAskDelete={setDeleting}
                />
              ))}
            </ul>
          </>
        )}
      </>
    )
  }

  return (
    <PageShell title="링크박스" action={settingsLink}>
      {body}
      {deleting && (
        <ConfirmDialog
          title="이 링크를 지울까요?"
          message="지운 링크는 되돌릴 수 없어요."
          confirmLabel="지우기"
          onConfirm={() => void confirmDelete()}
          onCancel={() => setDeleting(null)}
        />
      )}
    </PageShell>
  )
}
