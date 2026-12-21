import type { Loan } from '../../types/borrowboard';
import { isDueSoon, useStore } from '../../store';
import { relativeDue } from '../../lib/dates';
import { IconClock } from '../shared/Icons';

/** Active loans (mine as owner or borrower) due today or within 2 days. */
export function RemindersBanner({ loans }: { loans: Loan[] }) {
  const { currentUser, userName, itemName } = useStore();
  const soon = loans.filter((l) => isDueSoon(l.dueDate, 2)).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  if (soon.length === 0) return null;

  return (
    <div data-stagger className="flex gap-3 rounded-2xl border border-pending bg-pending-bg p-4" role="note">
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-bg text-pending"><IconClock size={18} /></span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-pending">Due soon: {soon.length} {soon.length === 1 ? 'loan' : 'loans'}</p>
        <ul className="mt-1 flex flex-col gap-0.5 text-sm text-pending">
          {soon.map((l) => (
            <li key={l.id}>
              {itemName(l.itemId)} · {l.borrowerId === currentUser?.id ? `return to ${userName(l.ownerId)}` : `${userName(l.borrowerId)} returns it`} · {relativeDue(l.dueDate).toLowerCase()}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
