// SHARED: converts public/data/campus-seed.json (relative day offsets) into AppState with local YYYY-MM-DD dates.
import type { AppState, BorrowRequest, Category, Loan, RequestStatus } from '../types/borrowboard';
import { addDaysLocal } from '../lib/dates';

type RawSeed = {
  currentUserId: string;
  users: { id: string; name: string; campusTag?: string }[];
  items: { id: string; name: string; category: Category; ownerId: string; description?: string; createdDaysAgo?: number }[];
  requests: { id: string; itemId: string; borrowerId: string; dueInDays: number; note?: string; status: RequestStatus; createdDaysAgo?: number }[];
  loans: { id: string; itemId: string; borrowerId: string; dueInDays: number; lentDaysAgo: number; returnedDaysAgo?: number }[];
};

const isoDaysAgo = (n = 0, hour = 10) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  if (n > 0) d.setHours(hour, (n * 7) % 60, 0, 0);
  return d.toISOString();
};

export function campusSeedToState(raw: RawSeed): AppState {
  const ownerOf = new Map(raw.items.map((i) => [i.id, i.ownerId]));
  const loans: Loan[] = raw.loans
    .filter((l) => ownerOf.has(l.itemId))
    .map((l) => ({
      id: l.id,
      itemId: l.itemId,
      ownerId: ownerOf.get(l.itemId)!,
      borrowerId: l.borrowerId,
      dueDate: addDaysLocal(l.dueInDays),
      lentAt: isoDaysAgo(l.lentDaysAgo, 11),
      returnedAt: l.returnedDaysAgo === undefined ? undefined : isoDaysAgo(l.returnedDaysAgo, 16),
    }));
  const requests: BorrowRequest[] = raw.requests.map((r) => ({
    id: r.id,
    itemId: r.itemId,
    borrowerId: r.borrowerId,
    dueDate: addDaysLocal(r.dueInDays),
    note: r.note,
    status: r.status,
    createdAt: isoDaysAgo(r.createdDaysAgo ?? 0, 9),
  }));
  return {
    currentUserId: raw.currentUserId,
    users: raw.users,
    items: raw.items.map((i) => ({
      id: i.id, name: i.name, category: i.category, ownerId: i.ownerId, description: i.description, createdAt: isoDaysAgo(i.createdDaysAgo ?? 0, 8),
    })),
    requests,
    loans,
    waitlist: [],
  };
}

export async function fetchCampusSeed(): Promise<AppState> {
  const res = await fetch('/data/campus-seed.json', { cache: 'no-store' });
  if (!res.ok) throw new Error(`Seed fetch failed: ${res.status}`);
  const raw = (await res.json()) as RawSeed;
  if (!Array.isArray(raw.users) || !Array.isArray(raw.items)) throw new Error('Bad seed');
  return campusSeedToState(raw);
}
