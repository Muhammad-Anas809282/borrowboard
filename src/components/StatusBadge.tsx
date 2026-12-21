// SHARED BASE FILE — one badge for every status.
import type { ComputedItemStatus } from '../types/borrowboard';

export type BadgeStatus = ComputedItemStatus | 'returned';

const STYLES: Record<BadgeStatus, { cls: string; label: string }> = {
  available: { cls: 'bg-available-bg text-available', label: 'Available' },
  pending: { cls: 'bg-pending-bg text-pending', label: 'Pending' },
  lent: { cls: 'bg-lent-bg text-lent', label: 'Lent out' },
  overdue: { cls: 'bg-overdue-bg text-overdue', label: 'Overdue' },
  returned: { cls: 'bg-returned-bg text-returned', label: 'Returned' },
};

export function StatusBadge({ status }: { status: BadgeStatus }) {
  const s = STYLES[status];
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.cls}`}>{s.label}</span>
  );
}
