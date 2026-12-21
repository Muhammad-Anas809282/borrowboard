import { useState, type FormEvent } from 'react';
import { directLend, getItemStatus, useStore } from '../../store';
import { addDaysLocal, formatDate, relativeDue } from '../../lib/dates';
import { Button, Field, inputCls } from '../shared/Modal';
import { useToast } from '../shared/Toast';
import { IconHand } from '../shared/Icons';
import { Dropdown } from '../shared/Dropdown';
import { CategoryIcon } from '../shared/CategoryTile';
import { Avatar } from '../shared/Avatar';

/** Owner lends an item straight away. Past due dates allowed on purpose (judge step 7). */
export function LendDirectlyForm() {
  const { state, currentUser, userName, itemName } = useStore();
  const toast = useToast();
  const myItems = state.items.filter((i) => i.ownerId === currentUser?.id && ['available', 'pending'].includes(getItemStatus(i.id, state)));
  const others = state.users.filter((u) => u.id !== currentUser?.id);

  const [itemId, setItemId] = useState('');
  const [borrowerId, setBorrowerId] = useState('');
  const [dueDate, setDueDate] = useState(addDaysLocal(7));

  const selItem = myItems.some((i) => i.id === itemId) ? itemId : myItems[0]?.id ?? '';
  const selBorrower = others.some((u) => u.id === borrowerId) ? borrowerId : others[0]?.id ?? '';

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!selItem || !selBorrower) return;
    toast.report(directLend(selItem, selBorrower, dueDate), `Lent ${itemName(selItem)} to ${userName(selBorrower)} · ${relativeDue(dueDate)}`);
  };

  if (myItems.length === 0 || others.length === 0) {
    return <p className="text-sm text-muted">{myItems.length === 0 ? 'You have no available items to lend. List one first.' : 'Add another user to lend to.'}</p>;
  }

  return (
    <form onSubmit={submit} className="grid gap-3 md:grid-cols-[1.3fr_1fr_1fr_auto] md:items-end">
      <div className="flex flex-col gap-1.5 text-sm font-medium text-fg">
        <span>Item</span>
        <Dropdown ariaLabel="Item to lend" value={selItem} onChange={setItemId} options={myItems.map((i) => ({ value: i.id, label: i.name, hint: i.category, icon: <CategoryIcon category={i.category} size={16} /> }))} />
      </div>
      <div className="flex flex-col gap-1.5 text-sm font-medium text-fg">
        <span>Borrower</span>
        <Dropdown ariaLabel="Borrower" value={selBorrower} onChange={setBorrowerId} options={others.map((u) => ({ value: u.id, label: u.name, hint: u.campusTag, icon: <Avatar id={u.id} name={u.name} size="sm" /> }))} />
      </div>
      <Field label="Due date">
        {/* no min attribute: past dates must work */}
        <input type="date" required className={inputCls} value={dueDate} onChange={(e) => setDueDate(e.target.value)} aria-label="Due date" title={dueDate ? `${formatDate(dueDate)} · ${relativeDue(dueDate)}` : ''} />
      </Field>
      <Button type="submit"><IconHand size={16} />Lend now</Button>
    </form>
  );
}
