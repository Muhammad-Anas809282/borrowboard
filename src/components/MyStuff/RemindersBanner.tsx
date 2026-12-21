import type { Loan } from '../../types/borrowboard';
import { getTodayLocalYYYYMMDD, isDueSoon, useStore } from '../../store';
import { formatDate } from '../../lib/dates';

/** Active loans (mine as owner or borrower) due today or within 2 days. */
export function RemindersBanner({ loans }: { loans: Loan[] }) {
  const { currentUser, userName, itemName } = useStore();
  const soon = loans.filter((l) => isDueSoon(l.dueDate, 2)).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  if (soon.length === 0) return null;
  const today = getTodayLocalYYYYMMDD();

  return (
    <div className="rounded-xl border border-pending bg-pending-bg p-4 text-pending" role="note">
      <p className="text-sm font-semibold">Due soon: {soon.length} {soon.length === 1 ? 'loan' : 'loans'}</p>
      <ul className="mt-2 flex flex-col gap-1 text-sm">
        {soon.map((l) => {
          const iAmBorrower = l.borrowerId === currentUser?.id;
          const who = iAmBorrower ? `return to ${userName(l.ownerId)}` : `${userName(l.borrowerId)} returns it`;
          return (
            <li key={l.id}>
              {itemName(l.itemId)} · {who} · {l.dueDate === today ? 'due today' : `due ${formatDate(l.dueDate)}`}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
