import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { describeStorageError } from '../db/errors'
import { getDefaultLinkStore, type LinkStore } from '../db/linkStore'
import { friendNames } from '../lib/friends'
import { LinkStoreContext } from './linkStoreContext'
import type { LinkItem } from '../lib/types'

interface State {
  links: LinkItem[]
  loading: boolean
  /** 화면에 그대로 보여줘도 되는 쉬운 한국어 문구. 오류가 없으면 null */
  error: string | null
}

/**
 * 링크 목록과 추가·수정·삭제를 화면에 제공한다. 화면은 저장소를 이 훅으로만 쓴다.
 *
 * 저장소 오류가 나면 던지지 않고 `error`에 문구를 채운다.
 * 추가·수정·삭제 함수는 오류가 났을 때 undefined를 돌려준다(updateLink의 null은 "없는 항목").
 */
export function useLinks(storeArg?: LinkStore) {
  const contextStore = useContext(LinkStoreContext)
  const store = storeArg ?? contextStore ?? getDefaultLinkStore()
  const [state, setState] = useState<State>({ links: [], loading: true, error: null })
  const mounted = useRef(false)

  const reload = useCallback(async (): Promise<void> => {
    try {
      const links = await store.listLinks()
      if (mounted.current) setState({ links, loading: false, error: null })
    } catch (error) {
      if (mounted.current) {
        setState({ links: [], loading: false, error: describeStorageError(error) })
      }
    }
  }, [store])

  useEffect(() => {
    mounted.current = true
    void reload()
    return () => {
      mounted.current = false
    }
  }, [reload])

  /** 저장소 작업을 실행하고, 성공하면 목록을 새로 읽는다. 실패하면 오류 문구를 채우고 undefined. */
  const mutate = useCallback(
    async <T>(operation: () => Promise<T>): Promise<T | undefined> => {
      let value: T
      try {
        value = await operation()
      } catch (error) {
        if (mounted.current) {
          setState((prev) => ({ ...prev, loading: false, error: describeStorageError(error) }))
        }
        return undefined
      }
      await reload()
      return value
    },
    [reload],
  )

  const addLink = useCallback(
    (...args: Parameters<LinkStore['addLink']>) => mutate(() => store.addLink(...args)),
    [mutate, store],
  )
  const addLinks = useCallback(
    (...args: Parameters<LinkStore['addLinks']>) => mutate(() => store.addLinks(...args)),
    [mutate, store],
  )
  const updateLink = useCallback(
    (...args: Parameters<LinkStore['updateLink']>) => mutate(() => store.updateLink(...args)),
    [mutate, store],
  )
  const deleteLink = useCallback(
    (...args: Parameters<LinkStore['deleteLink']>) => mutate(() => store.deleteLink(...args)),
    [mutate, store],
  )
  /** 모두 지웠으면 true, 저장소 오류면 undefined */
  const clearLinks = useCallback(
    () =>
      mutate(async () => {
        await store.clearLinks()
        return true as const
      }),
    [mutate, store],
  )
  const importBackup = useCallback(
    (...args: Parameters<LinkStore['importBackup']>) => mutate(() => store.importBackup(...args)),
    [mutate, store],
  )

  const exportBackup = useCallback(async () => {
    try {
      return await store.exportBackup()
    } catch (error) {
      if (mounted.current) {
        setState((prev) => ({ ...prev, error: describeStorageError(error) }))
      }
      return undefined
    }
  }, [store])

  const friends = useMemo(() => friendNames(state.links), [state.links])

  return {
    links: state.links,
    friends,
    loading: state.loading,
    error: state.error,
    reload,
    addLink,
    addLinks,
    updateLink,
    deleteLink,
    clearLinks,
    importBackup,
    exportBackup,
  }
}
