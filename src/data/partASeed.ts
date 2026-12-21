import type { AppState, Item } from '../types/borrowboard'
import { localDateOffset } from './dates'

export function createSeed(now = new Date()): AppState {
  const createdAt = now.toISOString()
  const users = [
    { id: 'seed-ayesha', name: 'Ayesha', campusTag: 'CS-26' },
    { id: 'seed-bilal', name: 'Bilal', campusTag: 'EE-26' },
    { id: 'seed-sara', name: 'Sara', campusTag: 'CS-27' },
  ]
  const inventory: Pick<Item, 'id' | 'name' | 'category' | 'ownerId'>[] = [
    { id: 'calculator', name: 'Scientific calculator', category: 'Electronics', ownerId: users[0].id },
    { id: 'charger', name: 'USB-C charger', category: 'Electronics', ownerId: users[0].id },
    { id: 'textbook', name: 'Engineering textbook', category: 'Books', ownerId: users[1].id },
    { id: 'kit', name: 'Breadboard kit', category: 'Lab Gear', ownerId: users[2].id },
    { id: 'racket', name: 'Badminton racket', category: 'Sports', ownerId: users[2].id },
    { id: 'markers', name: 'Whiteboard markers', category: 'Stationery', ownerId: users[1].id },
  ]
  return {
    currentUserId: users[0].id,
    users,
    items: inventory.map(item => ({ ...item, createdAt })),
    requests: [
      { id: 'seed-request', itemId: 'kit', borrowerId: users[0].id, dueDate: localDateOffset(3, now), status: 'pending', createdAt },
    ],
    loans: [
      { id: 'seed-loan-active', itemId: 'charger', ownerId: users[0].id, borrowerId: users[1].id, dueDate: localDateOffset(1, now), lentAt: createdAt },
      { id: 'seed-loan-overdue', itemId: 'textbook', ownerId: users[1].id, borrowerId: users[2].id, dueDate: localDateOffset(-1, now), lentAt: createdAt },
    ],
    waitlist: [],
  }
}
