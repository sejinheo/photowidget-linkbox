import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import App from '../src/App'
import { createLinkStore, type LinkStore } from '../src/db/linkStore'
import { LinkStoreContext } from '../src/hooks/linkStoreContext'

// 모든 이름은 가짜다(하늘, 보리, 도토리).
let dbCount = 0

/** 테스트마다 따로 쓰는 새 저장소 */
export function makeStore(): LinkStore {
  dbCount += 1
  let idCount = 0
  return createLinkStore({
    dbName: `screen-test-${dbCount}`,
    newId: () => `id-${(idCount += 1)}`,
  })
}

/** 앱 전체를 주소 path로 열고, 쓴 저장소와 사용자 흐름 도구를 돌려준다. */
export function renderAt(path: string, store: LinkStore = makeStore()) {
  const user = userEvent.setup()
  const view = render(
    <LinkStoreContext.Provider value={store}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </LinkStoreContext.Provider>,
  )
  return { store, user, ...view }
}

export const photoLink = (type: string, contentId: number | string) =>
  `https://photowidget.net/open/preview/?type=${type}&contentId=${contentId}`

export const DEV_WORDS = /JSON|IndexedDB|localStorage|DOMException|Quota|undefined|null|NaN/
