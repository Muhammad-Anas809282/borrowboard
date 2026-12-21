import type { AppState, ComputedItemStatus, Item, Loan } from '../types/borrowboard'

export type StoreResult = { ok: true } | { ok: false; error: string }
export type NewItem = Pick<Item, 'name' | 'category' | 'description' | 'photoDataUrl'>
export type ItemUpdates = Partial<NewItem>

export interface TrustScore {
  score: number | null
  returnedCount: number
  onTimeReturns: number
  lateReturns: number
}

export interface ItemRanking {
  itemId: string
  itemName: string
  count: number
}

export interface DashboardStats {
  activeLoans: number
  overdueLoans: number
  mostBorrowed: ItemRanking[]
  mostOverdue: ItemRanking[]
}

export interface StoreActions {
  switchUser(userId: string): StoreResult
  addUser(name: string, campusTag?: string): StoreResult
  addItem(data: NewItem): StoreResult
  editItem(itemId: string, updates: ItemUpdates): StoreResult
  deleteItem(itemId: string): StoreResult
  createRequest(itemId: string, borrowerId: string, dueDate: string, note?: string): StoreResult
  approveRequest(requestId: string): StoreResult
  declineRequest(requestId: string): StoreResult
  markReturned(loanId: string): StoreResult
  directLend(itemId: string, borrowerId: string, dueDate: string): StoreResult
  joinWaitlist(itemId: string, userId: string): StoreResult
  leaveWaitlist(itemId: string, userId: string): StoreResult
  resetDemoData(): StoreResult
  /** Added in integration: load a whole dataset (campus seed, reset) through the store. */
  replaceState(next: AppState): StoreResult
}

export interface StoreSelectors {
  getTodayLocalYYYYMMDD(): string
  isOverdue(dueDate: string): boolean
  isDueSoon(dueDate: string, days?: number): boolean
  getActiveLoanForItem(itemId: string): Loan | undefined
  getItemStatus(itemId: string): ComputedItemStatus
  getTrustScore(userId: string): TrustScore
  getDashboardStats(): DashboardStats
}

export type BorrowBoardStore = StoreActions & StoreSelectors & {
  getSnapshot(): AppState
  subscribe(listener: () => void): () => void
}

export type BorrowBoardView = StoreActions & StoreSelectors & { state: AppState }
