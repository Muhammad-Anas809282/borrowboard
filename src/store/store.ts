import { getTodayLocalYYYYMMDD, isCalendarDate, localDateOffset } from '../data/dates'
import { createSeed } from '../data/partASeed'
import { categories } from '../types/borrowboard'
import type { AppState, Loan } from '../types/borrowboard'
import type { BorrowBoardStore, ItemRanking, NewItem, StoreResult } from './contract'
import { browserStorage, loadState, storageKey } from './persistence'
import type { StoreStorage } from './persistence'

interface StoreOptions {
  storage?: StoreStorage
  now?: () => Date
  makeId?: () => string
}

const failure = (error: string): StoreResult => ({ ok: false, error })

export function createBorrowBoardStore({
  storage = browserStorage(),
  now = () => new Date(),
  makeId = () => globalThis.crypto.randomUUID(),
}: StoreOptions = {}): BorrowBoardStore {
  let state = loadState(storage, now())
  const listeners = new Set<() => void>()
  const today = () => getTodayLocalYYYYMMDD(now())
  const timestamp = () => now().toISOString()
  const activeLoan = (itemId: string) => state.loans.find(loan => loan.itemId === itemId && !loan.returnedAt)
  const isOverdue = (dueDate: string) => dueDate < today()

  function commit(next: AppState): StoreResult {
    try {
      storage?.setItem(storageKey, JSON.stringify(next))
    } catch (error) {
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        return failure('Browser storage is full. Try saving without the photo.')
      }
      return failure('Could not save this change. Browser storage may be full or unavailable.')
    }
    state = next
    listeners.forEach(listener => listener())
    return { ok: true }
  }

  function normalizeItem(item: NewItem): NewItem {
    return {
      name: item.name.trim(),
      category: item.category,
      description: item.description?.trim() || undefined,
      photoDataUrl: item.photoDataUrl?.trim() || undefined,
    }
  }

  function createLoan(itemId: string, ownerId: string, borrowerId: string, dueDate: string, requestId?: string) {
    if (activeLoan(itemId)) return failure('This item already has an active loan.')
    if (!isCalendarDate(dueDate)) return failure('Choose a valid return date.')
    if (ownerId === borrowerId || !state.users.some(user => user.id === borrowerId)) {
      return failure('Choose another borrower.')
    }
    const loan: Loan = { id: makeId(), itemId, ownerId, borrowerId, dueDate, requestId, lentAt: timestamp() }
    return commit({
      ...state,
      loans: [...state.loans, loan],
      waitlist: state.waitlist.filter(entry => entry.itemId !== itemId || entry.userId !== borrowerId),
      requests: state.requests.map(request => {
        if (request.itemId !== itemId || request.status !== 'pending') return request
        return { ...request, status: request.id === requestId ? 'approved' : 'declined' }
      }),
    })
  }

  function rankItems(loans: Loan[]): ItemRanking[] {
    const totals = new Map<string, number>()
    loans.forEach(loan => totals.set(loan.itemId, (totals.get(loan.itemId) ?? 0) + 1))
    return state.items
      .map(item => ({ itemId: item.id, itemName: item.name, count: totals.get(item.id) ?? 0 }))
      .filter(item => item.count > 0)
      .sort((a, b) => b.count - a.count || a.itemName.localeCompare(b.itemName))
  }

  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    switchUser(userId) {
      if (!state.users.some(user => user.id === userId)) return failure('User not found.')
      return commit({ ...state, currentUserId: userId })
    },
    addUser(name, campusTag) {
      const trimmed = name.trim()
      if (!trimmed) return failure('Enter a name.')
      const user = { id: makeId(), name: trimmed, campusTag: campusTag?.trim() || undefined }
      return commit({ ...state, currentUserId: user.id, users: [...state.users, user] })
    },
    addItem(input) {
      const item = normalizeItem(input)
      if (!item.name || !categories.includes(item.category)) return failure('Enter a name and select a category.')
      return commit({
        ...state,
        items: [...state.items, { ...item, id: makeId(), ownerId: state.currentUserId, createdAt: timestamp() }],
      })
    },
    editItem(itemId, updates) {
      const item = state.items.find(entry => entry.id === itemId)
      if (!item || item.ownerId !== state.currentUserId) return failure('Only the owner can edit this item.')
      const next = normalizeItem({ ...item, ...updates })
      if (!next.name || !categories.includes(next.category)) return failure('Enter a name and select a category.')
      return commit({ ...state, items: state.items.map(entry => entry.id === itemId ? { ...entry, ...next } : entry) })
    },
    deleteItem(itemId) {
      const item = state.items.find(entry => entry.id === itemId)
      if (!item || item.ownerId !== state.currentUserId) return failure('Only the owner can delete this item.')
      if (activeLoan(itemId)) return failure('Mark this item returned before deleting it.')
      return commit({
        ...state,
        items: state.items.filter(entry => entry.id !== itemId),
        requests: state.requests.filter(request => request.itemId !== itemId),
        waitlist: state.waitlist.filter(entry => entry.itemId !== itemId),
        loans: state.loans.map(loan => loan.itemId === itemId ? { ...loan, requestId: undefined } : loan),
      })
    },
    createRequest(itemId, borrowerId, dueDate, note) {
      const item = state.items.find(entry => entry.id === itemId)
      if (!item) return failure('Item not found.')
      if (borrowerId !== state.currentUserId || borrowerId === item.ownerId) return failure('Switch to another borrower to request this item.')
      if (activeLoan(itemId)) return failure('This item is already lent out.')
      if (!isCalendarDate(dueDate)) return failure('Choose a valid return date.')
      if (state.requests.some(request => request.itemId === itemId && request.borrowerId === borrowerId && request.status === 'pending')) {
        return failure('You already have a pending request for this item.')
      }
      return commit({
        ...state,
        requests: [...state.requests, {
          id: makeId(), itemId, borrowerId, dueDate, note: note?.trim() || undefined, status: 'pending', createdAt: timestamp(),
        }],
      })
    },
    approveRequest(requestId) {
      const request = state.requests.find(entry => entry.id === requestId)
      if (!request || request.status !== 'pending') return failure('This request is no longer pending.')
      const item = state.items.find(entry => entry.id === request.itemId)
      if (!item || item.ownerId !== state.currentUserId) return failure('Only the owner can approve this request.')
      return createLoan(item.id, item.ownerId, request.borrowerId, request.dueDate, requestId)
    },
    declineRequest(requestId) {
      const request = state.requests.find(entry => entry.id === requestId)
      if (!request || request.status !== 'pending') return failure('This request is no longer pending.')
      const item = state.items.find(entry => entry.id === request.itemId)
      if (!item || item.ownerId !== state.currentUserId) return failure('Only the owner can decline this request.')
      return commit({
        ...state,
        requests: state.requests.map(entry => entry.id === requestId ? { ...entry, status: 'declined' } : entry),
        waitlist: state.waitlist.filter(entry => entry.itemId !== item.id || entry.userId !== request.borrowerId),
      })
    },
    markReturned(loanId) {
      const loan = state.loans.find(entry => entry.id === loanId)
      if (!loan || loan.returnedAt) return failure('This loan is no longer active.')
      if (loan.ownerId !== state.currentUserId) return failure('Only the owner can mark this item returned.')
      return commit({ ...state, loans: state.loans.map(entry => entry.id === loanId ? { ...entry, returnedAt: timestamp() } : entry) })
    },
    directLend(itemId, borrowerId, dueDate) {
      const item = state.items.find(entry => entry.id === itemId)
      if (!item || item.ownerId !== state.currentUserId) return failure('Only the owner can lend this item.')
      return createLoan(itemId, item.ownerId, borrowerId, dueDate)
    },
    joinWaitlist(itemId, userId) {
      const item = state.items.find(entry => entry.id === itemId)
      const loan = activeLoan(itemId)
      if (!item || !loan) return failure('You can join the waitlist while this item is lent out.')
      if (userId !== state.currentUserId || item.ownerId === userId || loan.borrowerId === userId) {
        return failure('Only another borrower can join this waitlist.')
      }
      if (state.waitlist.some(entry => entry.itemId === itemId && entry.userId === userId)) {
        return failure('You are already on this waitlist.')
      }
      return commit({
        ...state,
        waitlist: [...state.waitlist, { id: makeId(), itemId, userId, createdAt: timestamp() }],
      })
    },
    leaveWaitlist(itemId, userId) {
      if (userId !== state.currentUserId) return failure('You can only remove your own place in the waitlist.')
      return commit({
        ...state,
        waitlist: state.waitlist.filter(entry => entry.itemId !== itemId || entry.userId !== userId),
      })
    },
    resetDemoData: () => commit(createSeed(now())),
    replaceState: next => commit(next),
    getTodayLocalYYYYMMDD: today,
    isOverdue,
    isDueSoon: (dueDate, days = 2) => {
      const date = now()
      return dueDate >= getTodayLocalYYYYMMDD(date) && dueDate <= localDateOffset(days, date)
    },
    getActiveLoanForItem: activeLoan,
    getItemStatus(itemId) {
      const loan = activeLoan(itemId)
      if (loan) return isOverdue(loan.dueDate) ? 'overdue' : 'lent'
      return state.requests.some(request => request.itemId === itemId && request.status === 'pending') ? 'pending' : 'available'
    },
    getTrustScore(userId) {
      const completed = state.loans.filter(loan => loan.borrowerId === userId && loan.returnedAt)
      const onTimeReturns = completed.filter(loan => getTodayLocalYYYYMMDD(new Date(loan.returnedAt!)) <= loan.dueDate).length
      const returnedCount = completed.length
      return {
        returnedCount, onTimeReturns, lateReturns: returnedCount - onTimeReturns,
        score: returnedCount ? Math.round(onTimeReturns / returnedCount * 100) : null,
      }
    },
    getDashboardStats() {
      const active = state.loans.filter(loan => !loan.returnedAt)
      const overdue = active.filter(loan => isOverdue(loan.dueDate))
      return { activeLoans: active.length, overdueLoans: overdue.length, mostBorrowed: rankItems(state.loans), mostOverdue: rankItems(overdue) }
    },
  }
}

export const borrowBoardStore = createBorrowBoardStore()
