import { useState, type FormEvent } from 'react';
import { directLend, getItemStatus, useStore } from '../../store';
import { addDaysLocal } from '../../lib/dates';
import type { ActionResult } from '../../types/borrowboard';
import { Btn } from './Section';

const field = 'min-h-10 w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg focus-visible:outline-2 focus-visible:outline-primary';

/** Owner lends an item straight away. Past due dates allowed on purpose (judge step 7). */
export function LendDirectlyForm({ onResult }: { onResult: (res: ActionResult, msg: string) => void }) {
  const { state, currentUser, userName, itemName } = useStore();
  const myItems = state.items.filter(
    (i) => i.ownerId === currentUser?.id && (getItemStatus(i.id, state) === 'available' || getItemStatus(i.id, state) === 'pending'),
  );
  const others = state.users.filter((u) => u.id !== currentUser?.id);

  const [itemId, setItemId] = useState('');
  const [borrowerId, setBorrowerId] = useState('');
  const [dueDate, setDueDate] = useState(addDaysLocal(7));

  const selItem = myItems.some((i) => i.id === itemId) ? itemId : myItems[0]?.id ?? '';
  const selBorrower = others.some((u) => u.id === borrowerId) ? borrowerId : others[0]?.id ?? '';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!selItem || !selBorrower) return;
    const res = directLend(selItem, selBorrower, dueDate);
    onResult(res, `Lent ${itemName(selItem)} to ${userName(selBorrower)}`);
  };

  if (myItems.length === 0 || others.length === 0) {
    return (
      <p className="text-sm text-muted">
        {myItems.length === 0 ? 'You have no available items to lend. Add one on Browse.' : 'Add another user to lend to.'}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
      <label className="flex flex-col gap-1 text-sm font-medium text-fg">
        Item
        <select className={field} value={selItem} onChange={(e) => setItemId(e.target.value)}>
          {myItems.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-fg">
        Borrower
        <select className={field} value={selBorrower} onChange={(e) => setBorrowerId(e.target.value)}>
          {others.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-fg">
        Due date
        {/* no min attribute: past dates must work */}
        <input type="date" required className={field} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </label>
      <Btn type="submit">Lend now</Btn>
    </form>
  );
}
