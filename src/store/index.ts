// Adapter over Okasha's Part A store (src/store/store.ts) — the single source of truth.
// Keeps the names the UI and Part B pages import, delegating every action and selector to
// `borrowBoardStore` and mapping only result/field shapes. New selectors are additive.
import { useSyncExternalStore } from 'react';
import type { ActionResult, AppState, ComputedItemStatus, DashboardStats, Item, Loan, TrustScore } from '../types/borrowboard';
import { borrowBoardStore as core } from './store';
import { storageKey } from './persistence';

export { borrowBoardStore } from './store';

// ---------- First visit: campus dataset through core.replaceState ----------
function hasSavedState(): boolean {
  try {
    return !!localStorage.getItem(storageKey);
  } catch {
    return false;
  }
}

async function loadDataset(): Promise<AppState | null> {
  try {
    const { fetchCampusSeed } = await import('../data/campusSeed');
    return await fetchCampusSeed();
  } catch (e) {
    console.warn('BorrowBoard: dataset fetch failed, keeping Part A seed', e);
    return null;
  }
}

let ready = hasSavedState();
const readyListeners = new Set<() => void>();
function markReady() {
  ready = true;
  readyListeners.forEach((l) => l());
}
if (!ready) {
  loadDataset().then((s) => {
    if (s) core.replaceState(s);
    else core.resetDemoData(); // persist Part A seed
    markReady();
  });
}

export function useStoreReady(): boolean {
  return useSyncExternalStore(
    (l) => { readyListeners.add(l); return () => readyListeners.delete(l); },
    () => ready,
    () => ready,
  );
}

// ---------- State ----------
export const getState = (): AppState => core.getSnapshot();

export function useStore() {
  const s = useSyncExternalStore(core.subscribe, core.getSnapshot, core.getSnapshot);
  const currentUser = s.users.find((u) => u.id === s.currentUserId) ?? s.users[0];
  return {
    state: s,
    currentUser,
    userName: (id: string) => s.users.find((u) => u.id === id)?.name ?? 'Unknown user',
    itemName: (id: string) => s.items.find((i) => i.id === id)?.name ?? 'Removed item',
  };
}

// ---------- Actions (Part A rules: owner-only edits, borrower must be current user, no delete while lent) ----------
const r = (res: { ok: boolean; error?: string }): ActionResult => (res.ok ? { ok: true } : { ok: false, error: res.error });

export const switchUser = (userId: string) => r(core.switchUser(userId));
export const addUser = (name: string, campusTag?: string) => r(core.addUser(name, campusTag));
export const addItem = (data: Omit<Item, 'id' | 'createdAt' | 'ownerId'> & { ownerId?: string }) =>
  r(core.addItem({ name: data.name, category: data.category, description: data.description, photoDataUrl: data.photoDataUrl }));
export const editItem = (itemId: string, updates: Partial<Pick<Item, 'name' | 'category' | 'description' | 'photoDataUrl'>>) =>
  r(core.editItem(itemId, updates));
export const deleteItem = (itemId: string) => r(core.deleteItem(itemId));
export const createRequest = (itemId: string, borrowerId: string, dueDate: string, note?: string) =>
  r(core.createRequest(itemId, borrowerId, dueDate, note));
export const approveRequest = (requestId: string) => r(core.approveRequest(requestId));
export const declineRequest = (requestId: string) => r(core.declineRequest(requestId));
export const markReturned = (loanId: string) => r(core.markReturned(loanId));
export const directLend = (itemId: string, borrowerId: string, dueDate: string) => r(core.directLend(itemId, borrowerId, dueDate));
export const joinWaitlist = (itemId: string, userId: string) => r(core.joinWaitlist(itemId, userId));
export const leaveWaitlist = (itemId: string, userId: string) => r(core.leaveWaitlist(itemId, userId));

/** Reset loads the campus dataset through the store (falls back to Part A's seed). */
export async function resetDemoData(): Promise<ActionResult> {
  const s = await loadDataset();
  return r(s ? core.replaceState(s) : core.resetDemoData());
}

// ---------- Selectors (the optional state arg is accepted for call-site compatibility) ----------
export const getTodayLocalYYYYMMDD = (): string => core.getTodayLocalYYYYMMDD();
export const isOverdue = (dueDate: string): boolean => core.isOverdue(dueDate);
export const isDueSoon = (dueDate: string, days = 2): boolean => core.isDueSoon(dueDate, days);
export const getActiveLoanForItem = (itemId: string, _s?: AppState): Loan | undefined => core.getActiveLoanForItem(itemId);
export const getItemStatus = (itemId: string, _s?: AppState): ComputedItemStatus => core.getItemStatus(itemId);

export function getTrustScore(userId: string, _s?: AppState): TrustScore {
  const t = core.getTrustScore(userId);
  return { score: t.score, onTime: t.onTimeReturns, late: t.lateReturns };
}

export function getDashboardStats(_s?: AppState): DashboardStats {
  const s = core.getSnapshot();
  const base = core.getDashboardStats();
  // New selector (additive): borrowers ranked by currently overdue loans.
  const byUser = new Map<string, number>();
  s.loans.filter((l) => !l.returnedAt && core.isOverdue(l.dueDate)).forEach((l) => byUser.set(l.borrowerId, (byUser.get(l.borrowerId) ?? 0) + 1));
  return {
    totalItems: s.items.length,
    // Requestable now: no active loan (pending requests do not block new requests).
    availableCount: s.items.filter((i) => !core.getActiveLoanForItem(i.id)).length,
    activeLoans: base.activeLoans,
    overdueCount: base.overdueLoans,
    pendingRequests: s.requests.filter((q) => q.status === 'pending').length,
    mostBorrowed: base.mostBorrowed.slice(0, 5).map((m) => ({ itemId: m.itemId, count: m.count })),
    mostOverdue: [...byUser.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([userId, count]) => ({ userId, count })),
  };
}
