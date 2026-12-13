import { createContext } from 'react'
import type { LinkStore } from '../db/linkStore'

/**
 * 화면에 저장소를 넣어 주는 통로. 안 넣으면 앱의 기본 저장소를 쓴다.
 * 테스트에서는 이것으로 가짜 저장소를 갈아 끼운다(화면은 저장소를 직접 부르지 않는다).
 */
export const LinkStoreContext = createContext<LinkStore | null>(null)
