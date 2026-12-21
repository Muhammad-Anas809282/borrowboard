import { useSyncExternalStore } from 'react'
import type { BorrowBoardView } from './contract'
import { borrowBoardStore } from './store'

export function useBorrowBoard(): BorrowBoardView {
  const state = useSyncExternalStore(borrowBoardStore.subscribe, borrowBoardStore.getSnapshot)
  return { ...borrowBoardStore, state }
}
