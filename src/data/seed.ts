// SHARED BASE FILE — sample data so judges never see an empty screen.
// Dates are relative to today so the overdue/due-soon examples stay correct on any day.
import type { AppState } from '../types/borrowboard';
import { addDaysLocal } from '../lib/dates';

export function createSeedState(): AppState {
  const now = new Date().toISOString();
  return {
    currentUserId: 'u_ayesha',
    users: [
      { id: 'u_ayesha', name: 'Ayesha Khan', campusTag: 'CS-26' },
      { id: 'u_bilal', name: 'Bilal Ahmed', campusTag: 'EE-25' },
      { id: 'u_sara', name: 'Sara Malik', campusTag: 'BBA-27' },
    ],
    items: [
      { id: 'i_arduino', name: 'Arduino Uno Kit', category: 'Electronics', ownerId: 'u_ayesha', description: 'Board, breadboard and jumper wires', createdAt: now },
      { id: 'i_clrs', name: 'Introduction to Algorithms (CLRS)', category: 'Books', ownerId: 'u_ayesha', createdAt: now },
      { id: 'i_labcoat', name: 'Lab Coat (M)', category: 'Lab Gear', ownerId: 'u_bilal', createdAt: now },
      { id: 'i_racket', name: 'Badminton Racket', category: 'Sports', ownerId: 'u_bilal', createdAt: now },
      { id: 'i_drafter', name: 'Engineering Drafter Set', category: 'Stationery', ownerId: 'u_sara', createdAt: now },
      { id: 'i_headphones', name: 'Noise-cancelling Headphones', category: 'Electronics', ownerId: 'u_sara', createdAt: now },
    ],
    requests: [
      { id: 'r_seed_pending', itemId: 'i_arduino', borrowerId: 'u_sara', dueDate: addDaysLocal(5), note: 'For my robotics lab on Friday', status: 'pending', createdAt: now },
      { id: 'r_seed_active', itemId: 'i_racket', borrowerId: 'u_ayesha', dueDate: addDaysLocal(1), status: 'approved', createdAt: now },
      { id: 'r_seed_overdue', itemId: 'i_drafter', borrowerId: 'u_bilal', dueDate: addDaysLocal(-3), status: 'approved', createdAt: now },
    ],
    loans: [
      { id: 'l_seed_active', itemId: 'i_racket', requestId: 'r_seed_active', ownerId: 'u_bilal', borrowerId: 'u_ayesha', dueDate: addDaysLocal(1), lentAt: now },
      { id: 'l_seed_overdue', itemId: 'i_drafter', requestId: 'r_seed_overdue', ownerId: 'u_sara', borrowerId: 'u_bilal', dueDate: addDaysLocal(-3), lentAt: now },
    ],
    waitlist: [],
  };
}
