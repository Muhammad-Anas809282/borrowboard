// ⚠ STAND-IN STORE — Okasha owns src/store/*. This file implements the exact §5.4 contract
// so Part B (My Stuff + Dashboard) can be built and gate-tested before Okasha's store lands.
// Replace with Okasha's implementation on merge; keep the same exported names.
import { useSyncExternalStore } from 'react';
import type {
  ActionResult, AppState, BorrowRequest, ComputedItemStatus, DashboardStats, Item, Loan, TrustScore,
} from '../types/borrowboard';
import { createSeedState } from '../data/seed';
import { getTodayLocalYYYYMMDD, isDueSoon, isOverdue, toLocalYYYYMMDD } from '../lib/dates';

export { getTodayLocalYYYYMMDD, isOverdue, isDueSoon };

const STORAGE_KEY = 'borrowboard_v1';

const uid = (p: string) =>
  `${p}_${typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : Math.random().toString(36).slice(2)}`;

function isValidState(s: unknown): s is AppState {
  if (!s || typeof s !== 'object') return false;
  const o = s as Record<string, unknown>;
  return typeof o.currentUserId === 'string' &&
    ['users', 'items', 'requests', 'loans', 'waitlist'].every((k) => Array.isArray(o[k]));
}

function readSaved(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isValidState(parsed)) return parsed;
    }
  } catch {
    // corrupted JSON or storage blocked → fall back to seed
  }
  return null;
}

function load(): AppState {
  const saved = readSaved();
  if (saved) return saved;
  const seed = createSeedState();
  persist(seed);
  return seed;
}

function persist(s: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    return true;
  } catch (e) {
    console.warn('BorrowBoard: could not save to localStorage', e);
    return false;
  }
}

// First visit: fetch the campus dataset (public/data/campus-seed.json); fall back to the inline seed.
const savedAtStart = readSaved();
let state: AppState = savedAtStart ?? createSeedState();
let ready = savedAtStart !== null;
const listeners = new Set<() => void>();
const readyListeners = new Set<() => void>();

async function loadDataset(): Promise<AppState> {
  try {
    const { fetchCampusSeed } = await import('../data/campusSeed');
    return await fetchCampusSeed();
  } catch (e) {
    console.warn('BorrowBoard: dataset fetch failed, using inline seed', e);
    return createSeedState();
  }
}

if (!ready) {
  loadDataset().then((s) => {
    state = s;
    persist(s);
    ready = true;
    listeners.forEach((l) => l());
    readyListeners.forEach((l) => l());
  });
}

/** NEW selector: true once the store has data (saved state or fetched dataset). */
export function useStoreReady(): boolean {
  return useSyncExternalStore(
    (l) => { readyListeners.add(l); return () => readyListeners.delete(l); },
    () => ready,
    () => ready,
  );
}

function setState(next: AppState): ActionResult {
  state = next;
  const saved = persist(next);
  listeners.forEach((l) => l());
  return saved ? { ok: true } : { ok: false, error: 'Saved for this session, but storage is full.' };
}

export function getState(): AppState {
  return state;
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

// Keep tabs in sync.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      state = load();
      listeners.forEach((l) => l());
    }
  });
}

// ---------- Users ----------
export function switchUser(userId: string): ActionResult {
  if (!state.users.some((u) => u.id === userId)) return { ok: false, error: 'User not found.' };
  return setState({ ...state, currentUserId: userId });
}

export function addUser(name: string, campusTag?: string): ActionResult {
  const n = name.trim();
  if (!n) return { ok: false, error: 'Name is required.' };
  const user = { id: uid('u'), name: n, campusTag: campusTag?.trim() || undefined };
  return setState({ ...state, users: [...state.users, user], currentUserId: user.id });
}

// ---------- Items ----------
export function addItem(data: Omit<Item, 'id' | 'createdAt'>): ActionResult {
  if (!data.name.trim()) return { ok: false, error: 'Item name is required.' };
  const item: Item = { ...data, name: data.name.trim(), id: uid('i'), createdAt: new Date().toISOString() };
  return setState({ ...state, items: [item, ...state.items] });
}

export function editItem(itemId: string, updates: Partial<Omit<Item, 'id' | 'ownerId' | 'createdAt'>>): ActionResult {
  if (!state.items.some((i) => i.id === itemId)) return { ok: false, error: 'Item not found.' };
  return setState({ ...state, items: state.items.map((i) => (i.id === itemId ? { ...i, ...updates } : i)) });
}

export function deleteItem(itemId: string): ActionResult {
  const now = new Date().toISOString();
  return setState({
    ...state,
    items: state.items.filter((i) => i.id !== itemId),
    requests: state.requests.filter((r) => !(r.itemId === itemId && r.status === 'pending')),
    waitlist: state.waitlist.filter((w) => w.itemId !== itemId),
    // close active loans, keep history for trust score
    loans: state.loans.map((l) => (l.itemId === itemId && !l.returnedAt ? { ...l, returnedAt: now } : l)),
  });
}

// ---------- Selectors ----------
export function getActiveLoanForItem(itemId: string, s: AppState = state): Loan | undefined {
  return s.loans.find((l) => l.itemId === itemId && !l.returnedAt);
}

export function getItemStatus(itemId: string, s: AppState = state): ComputedItemStatus {
  const loan = getActiveLoanForItem(itemId, s);
  if (loan) return isOverdue(loan.dueDate) ? 'overdue' : 'lent';
  if (s.requests.some((r) => r.itemId === itemId && r.status === 'pending')) return 'pending';
  return 'available';
}

function wasLate(l: Loan): boolean {
  if (!l.returnedAt) return isOverdue(l.dueDate);
  return toLocalYYYYMMDD(new Date(l.returnedAt)) > l.dueDate;
}

export function getTrustScore(userId: string, s: AppState = state): TrustScore {
  let onTime = 0;
  let late = 0;
  for (const l of s.loans) {
    if (l.borrowerId !== userId) continue;
    if (wasLate(l)) late++;
    else if (l.returnedAt) onTime++;
  }
  const total = onTime + late;
  return { score: total ? Math.round((onTime / total) * 100) : null, onTime, late };
}

export function getDashboardStats(s: AppState = state): DashboardStats {
  const active = s.loans.filter((l) => !l.returnedAt);
  const borrowCounts = new Map<string, number>();
  const overdueCounts = new Map<string, number>();
  for (const l of s.loans) {
    borrowCounts.set(l.itemId, (borrowCounts.get(l.itemId) ?? 0) + 1);
    if (wasLate(l)) overdueCounts.set(l.borrowerId, (overdueCounts.get(l.borrowerId) ?? 0) + 1);
  }
  const top = <K extends string>(m: Map<string, number>, key: K) =>
    [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, count]) => ({ [key]: id, count }) as Record<K, string> & { count: number });
  return {
    totalItems: s.items.length,
    availableCount: s.items.filter((i) => getItemStatus(i.id, s) === 'available').length,
    activeLoans: active.length,
    overdueCount: active.filter((l) => isOverdue(l.dueDate)).length,
    pendingRequests: s.requests.filter((r) => r.status === 'pending').length,
    mostBorrowed: top(borrowCounts, 'itemId'),
    mostOverdue: top(overdueCounts, 'userId'),
  };
}

// ---------- Requests & Lending ----------
export function createRequest(itemId: string, borrowerId: string, dueDate: string, note?: string): ActionResult {
  const item = state.items.find((i) => i.id === itemId);
  if (!item) return { ok: false, error: 'Item not found.' };
  if (item.ownerId === borrowerId) return { ok: false, error: 'You cannot borrow your own item.' };
  if (!dueDate) return { ok: false, error: 'Pick a return date.' };
  if (getActiveLoanForItem(itemId)) return { ok: false, error: 'This item is already lent out.' };
  if (state.requests.some((r) => r.itemId === itemId && r.borrowerId === borrowerId && r.status === 'pending'))
    return { ok: false, error: 'You already requested this item.' };
  const req: BorrowRequest = {
    id: uid('r'), itemId, borrowerId, dueDate, note: note?.trim() || undefined, status: 'pending', createdAt: new Date().toISOString(),
  };
  return setState({ ...state, requests: [...state.requests, req] });
}

export function approveRequest(requestId: string): ActionResult {
  const req = state.requests.find((r) => r.id === requestId);
  if (!req || req.status !== 'pending') return { ok: false, error: 'Request is no longer pending.' };
  const item = state.items.find((i) => i.id === req.itemId);
  if (!item) return { ok: false, error: 'Item was removed.' };
  if (getActiveLoanForItem(item.id)) return { ok: false, error: 'Item is already lent out.' };
  const loan: Loan = {
    id: uid('l'), itemId: item.id, requestId: req.id, ownerId: item.ownerId, borrowerId: req.borrowerId,
    dueDate: req.dueDate, lentAt: new Date().toISOString(),
  };
  return setState({
    ...state,
    requests: state.requests.map((r) =>
      r.id === req.id ? { ...r, status: 'approved' } : r.itemId === item.id && r.status === 'pending' ? { ...r, status: 'declined' } : r,
    ),
    loans: [...state.loans, loan],
  });
}

export function declineRequest(requestId: string): ActionResult {
  const req = state.requests.find((r) => r.id === requestId);
  if (!req || req.status !== 'pending') return { ok: false, error: 'Request is no longer pending.' };
  return setState({ ...state, requests: state.requests.map((r) => (r.id === requestId ? { ...r, status: 'declined' } : r)) });
}

export function markReturned(loanId: string): ActionResult {
  const loan = state.loans.find((l) => l.id === loanId);
  if (!loan || loan.returnedAt) return { ok: false, error: 'Loan is already closed.' };
  return setState({ ...state, loans: state.loans.map((l) => (l.id === loanId ? { ...l, returnedAt: new Date().toISOString() } : l)) });
}

export function directLend(itemId: string, borrowerId: string, dueDate: string): ActionResult {
  const item = state.items.find((i) => i.id === itemId);
  if (!item) return { ok: false, error: 'Item not found.' };
  if (item.ownerId === borrowerId) return { ok: false, error: 'Pick someone other than the owner.' };
  if (!dueDate) return { ok: false, error: 'Pick a due date.' };
  if (getActiveLoanForItem(itemId)) return { ok: false, error: 'Item is already lent out.' };
  const loan: Loan = { id: uid('l'), itemId, ownerId: item.ownerId, borrowerId, dueDate, lentAt: new Date().toISOString() };
  return setState({
    ...state,
    requests: state.requests.map((r) => (r.itemId === itemId && r.status === 'pending' ? { ...r, status: 'declined' } : r)),
    loans: [...state.loans, loan],
  });
}

// ---------- Waitlist ----------
export function joinWaitlist(itemId: string, userId: string): ActionResult {
  if (state.waitlist.some((w) => w.itemId === itemId && w.userId === userId)) return { ok: true };
  return setState({ ...state, waitlist: [...state.waitlist, { id: uid('w'), itemId, userId, createdAt: new Date().toISOString() }] });
}

export function leaveWaitlist(itemId: string, userId: string): ActionResult {
  return setState({ ...state, waitlist: state.waitlist.filter((w) => !(w.itemId === itemId && w.userId === userId)) });
}

export async function resetDemoData(): Promise<ActionResult> {
  return setState(await loadDataset());
}

// ---------- React hook ----------
export function useStore() {
  const s = useSyncExternalStore(subscribe, getState, getState);
  const currentUser = s.users.find((u) => u.id === s.currentUserId) ?? s.users[0];
  return {
    state: s,
    currentUser,
    userName: (id: string) => s.users.find((u) => u.id === id)?.name ?? 'Unknown user',
    itemName: (id: string) => s.items.find((i) => i.id === id)?.name ?? 'Removed item',
  };
}
