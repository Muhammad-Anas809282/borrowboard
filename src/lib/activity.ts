// SHARED: activity feed + notifications derived from the store (no extra stored state).
import type { AppState } from '../types/borrowboard';
import { isDueSoon, isOverdue } from './dates';

export type ActivityKind = 'requested' | 'lent' | 'returned' | 'declined' | 'listed';
export interface Activity { id: string; kind: ActivityKind; at: string; itemId: string; actorId: string; otherId?: string }

export function getActivity(s: AppState, limit = 30): Activity[] {
  const out: Activity[] = [];
  for (const r of s.requests) {
    out.push({ id: `req-${r.id}`, kind: 'requested', at: r.createdAt, itemId: r.itemId, actorId: r.borrowerId });
  }
  for (const l of s.loans) {
    out.push({ id: `lent-${l.id}`, kind: 'lent', at: l.lentAt, itemId: l.itemId, actorId: l.ownerId, otherId: l.borrowerId });
    if (l.returnedAt) out.push({ id: `ret-${l.id}`, kind: 'returned', at: l.returnedAt, itemId: l.itemId, actorId: l.borrowerId, otherId: l.ownerId });
  }
  for (const i of s.items) out.push({ id: `lst-${i.id}`, kind: 'listed', at: i.createdAt, itemId: i.id, actorId: i.ownerId });
  return out.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}

export function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.round(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d}d ago`;
}

export type NoticeKind = 'request' | 'overdue' | 'dueSoon' | 'available';
export interface Notice { id: string; kind: NoticeKind; itemId: string; otherId: string; dueDate?: string; at: string }

/** Things the current user should act on. */
export function getNotices(s: AppState, userId: string): Notice[] {
  const mine = new Set(s.items.filter((i) => i.ownerId === userId).map((i) => i.id));
  const out: Notice[] = [];
  for (const r of s.requests) {
    if (r.status === 'pending' && mine.has(r.itemId)) out.push({ id: `n-req-${r.id}`, kind: 'request', itemId: r.itemId, otherId: r.borrowerId, dueDate: r.dueDate, at: r.createdAt });
  }
  for (const l of s.loans) {
    if (l.returnedAt || (l.ownerId !== userId && l.borrowerId !== userId)) continue;
    const other = l.ownerId === userId ? l.borrowerId : l.ownerId;
    if (isOverdue(l.dueDate)) out.push({ id: `n-od-${l.id}`, kind: 'overdue', itemId: l.itemId, otherId: other, dueDate: l.dueDate, at: l.lentAt });
    else if (isDueSoon(l.dueDate, 2)) out.push({ id: `n-ds-${l.id}`, kind: 'dueSoon', itemId: l.itemId, otherId: other, dueDate: l.dueDate, at: l.lentAt });
  }
  // Waitlist: the item was returned after I joined, and nobody has it now.
  for (const w of s.waitlist) {
    if (w.userId !== userId || !s.items.some((i) => i.id === w.itemId)) continue;
    if (s.loans.some((l) => l.itemId === w.itemId && !l.returnedAt)) continue;
    const back = s.loans
      .filter((l) => l.itemId === w.itemId && l.returnedAt && l.returnedAt > w.createdAt)
      .sort((a, b) => (b.returnedAt ?? '').localeCompare(a.returnedAt ?? ''))[0];
    if (back) out.push({ id: `n-wl-${w.id}-${back.id}`, kind: 'available', itemId: w.itemId, otherId: back.ownerId, at: back.returnedAt! });
  }
  const order: Record<NoticeKind, number> = { available: 0, overdue: 1, request: 2, dueSoon: 3 };
  return out.sort((a, b) => order[a.kind] - order[b.kind] || b.at.localeCompare(a.at));
}
