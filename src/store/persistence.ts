import { createSeed } from '../data/partASeed'
import type { AppState } from '../types/borrowboard'

export const storageKey = 'borrowboard_v1'
export type StoreStorage = Pick<Storage, 'getItem' | 'setItem'>

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function hasRecords(value: unknown, required: string[]) {
  return Array.isArray(value) && value.every(entry =>
    isRecord(entry) && required.every(field => typeof entry[field] === 'string'),
  )
}

function isAppState(data: unknown): data is AppState {
  return isRecord(data)
    && typeof data.currentUserId === 'string'
    && hasRecords(data.users, ['id', 'name'])
    && hasRecords(data.items, ['id', 'name', 'category', 'ownerId', 'createdAt'])
    && hasRecords(data.requests, ['id', 'itemId', 'borrowerId', 'dueDate', 'status', 'createdAt'])
    && hasRecords(data.loans, ['id', 'itemId', 'ownerId', 'borrowerId', 'dueDate', 'lentAt'])
    && hasRecords(data.waitlist, ['id', 'itemId', 'userId', 'createdAt'])
    && (data.users as AppState['users']).some(user => user.id === data.currentUserId)
}

export function loadState(storage: StoreStorage | undefined, now: Date) {
  try {
    const data: unknown = JSON.parse(storage?.getItem(storageKey) ?? 'null')
    if (isAppState(data)) return data
  } catch {
    // Fall back to sample data if browser storage is inaccessible or corrupt.
  }
  return createSeed(now)
}

export function browserStorage() {
  try {
    return typeof window === 'undefined' ? undefined : window.localStorage
  } catch {
    return undefined
  }
}
