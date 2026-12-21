import { useEffect, useState } from 'react';
import { deleteItem, getActiveLoanForItem, getItemStatus, joinWaitlist, leaveWaitlist, useStore } from '../../store';
import { formatDate, relativeDue, toLocalYYYYMMDD } from '../../lib/dates';
import { timeAgo } from '../../lib/activity';
import { StatusBadge } from '../StatusBadge';
import { Avatar } from './Avatar';
import { CategoryTile } from './CategoryTile';
import { Button, ConfirmDialog } from './Modal';
import { useToast } from './Toast';
import { useUi } from './UiProvider';
import { IconBell, IconEdit, IconSend, IconTrash, IconX } from './Icons';
import { useDrawerMotion } from './motion';

export function ItemDrawer({ itemId, onClose }: { itemId: string | null; onClose: () => void }) {
  const { state, currentUser, userName } = useStore();
  const toast = useToast();
  const ui = useUi();
  const [confirmDel, setConfirmDel] = useState(false);
  const item = itemId ? state.items.find((i) => i.id === itemId) : undefined;
  const open = !!item;
  const { panel, backdrop } = useDrawerMotion(open);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && !confirmDel && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [open, onClose, confirmDel]);

  if (!item) return null;
  const me = currentUser?.id ?? '';
  const status = getItemStatus(item.id, state);
  const active = getActiveLoanForItem(item.id, state);
  const isOwner = item.ownerId === me;
  const onWaitlist = state.waitlist.some((w) => w.itemId === item.id && w.userId === me);
  const waitCount = state.waitlist.filter((w) => w.itemId === item.id).length;
  const myPending = state.requests.some((r) => r.itemId === item.id && r.borrowerId === me && r.status === 'pending');
  const history = state.loans.filter((l) => l.itemId === item.id).sort((a, b) => b.lentAt.localeCompare(a.lentAt));

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={`${item.name} details`}>
      <div ref={backdrop} className="absolute inset-0 bg-fg/40" onClick={onClose} aria-hidden="true" />
      <aside ref={panel} className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-border bg-bg shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-3">
          <span className="text-sm font-semibold text-muted">Item details</span>
          <button type="button" onClick={onClose} aria-label="Close details" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-surface hover:text-fg"><IconX size={18} /></button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <CategoryTile category={item.category} photo={item.photoDataUrl} className="h-48" />
          <div className="mt-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-fg">{item.name}</h2>
              <p className="mt-0.5 text-sm text-muted">{item.category}</p>
            </div>
            <StatusBadge status={status} />
          </div>
          {item.description && <p className="mt-3 text-sm text-fg">{item.description}</p>}

          <div className="mt-4 flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
            <Avatar id={item.ownerId} name={userName(item.ownerId)} />
            <div className="text-sm">
              <p className="text-muted">Owner</p>
              <p className="font-semibold text-fg">{userName(item.ownerId)}</p>
            </div>
          </div>

          {active && (
            <div className={`mt-3 rounded-xl border p-3 text-sm ${status === 'overdue' ? 'border-overdue bg-overdue-bg' : 'border-lent bg-lent-bg'}`}>
              <p className={status === 'overdue' ? 'font-semibold text-overdue' : 'font-semibold text-lent'}>With {userName(active.borrowerId)}</p>
              <p className={status === 'overdue' ? 'text-overdue' : 'text-lent'}>{formatDate(active.dueDate)} · {relativeDue(active.dueDate)}</p>
            </div>
          )}

          <h3 className="mt-6 text-sm font-semibold text-fg">Loan history</h3>
          {history.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Never borrowed yet.</p>
          ) : (
            <ol className="mt-3 border-l-2 border-border pl-4">
              {history.map((l) => {
                const late = l.returnedAt ? toLocalYYYYMMDD(new Date(l.returnedAt)) > l.dueDate : false;
                return (
                  <li key={l.id} className="relative mb-4 last:mb-0">
                    <span className={`absolute -left-[23px] top-1 size-3 rounded-full border-2 border-bg ${!l.returnedAt ? 'bg-lent' : late ? 'bg-overdue' : 'bg-available'}`} />
                    <p className="text-sm font-medium text-fg">{userName(l.borrowerId)}</p>
                    <p className="text-xs text-muted">
                      Lent {timeAgo(l.lentAt)} · due {formatDate(l.dueDate)} · {l.returnedAt ? (late ? 'returned late' : 'returned on time') : 'still out'}
                    </p>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border px-5 py-3">
          {isOwner ? (
            <>
              <Button variant="ghost" onClick={() => ui.openEditItem(item.id)}><IconEdit size={16} />Edit</Button>
              <Button variant="danger" onClick={() => setConfirmDel(true)}><IconTrash size={16} />Delete</Button>
            </>
          ) : status === 'lent' || status === 'overdue' ? (
            <Button
              variant={onWaitlist ? 'ghost' : 'soft'}
              onClick={() => toast.report(onWaitlist ? leaveWaitlist(item.id, me) : joinWaitlist(item.id, me), onWaitlist ? 'Left the waitlist' : "You're on the waitlist")}
            >
              <IconBell size={16} />{onWaitlist ? 'Leave waitlist' : `Join waitlist${waitCount ? ` (${waitCount})` : ''}`}
            </Button>
          ) : myPending ? (
            <p className="text-sm text-muted">Your request is pending with {userName(item.ownerId)}.</p>
          ) : (
            <Button onClick={() => ui.openRequest(item.id)}><IconSend size={16} />Request to borrow</Button>
          )}
        </div>
      </aside>

      <ConfirmDialog
        open={confirmDel}
        onClose={() => setConfirmDel(false)}
        title={`Delete ${item.name}?`}
        message={active ? 'It is currently lent out. Deleting closes that loan and removes pending requests and waitlist entries.' : 'Pending requests and waitlist entries for it are removed too.'}
        confirmLabel="Delete item"
        danger
        onConfirm={() => { toast.report(deleteItem(item.id), `Deleted ${item.name}`); onClose(); }}
      />
    </div>
  );
}
