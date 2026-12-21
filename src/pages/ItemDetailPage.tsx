import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteItem, getActiveLoanForItem, getItemStatus, getTrustScore, joinWaitlist, leaveWaitlist, useStore } from '../store';
import { formatDate, relativeDue, toLocalYYYYMMDD } from '../lib/dates';
import { timeAgo } from '../lib/activity';
import { ROUTES, itemPath, userPath } from '../routes';
import { StatusBadge } from '../components/StatusBadge';
import { Avatar } from '../components/shared/Avatar';
import { CategoryTile } from '../components/shared/CategoryTile';
import { Button, ConfirmDialog } from '../components/shared/Modal';
import { EmptyState } from '../components/shared/EmptyState';
import { FavoriteButton } from '../components/shared/FavoriteButton';
import { useToast } from '../components/shared/Toast';
import { useUi } from '../components/shared/UiProvider';
import { TrustScoreBadge } from '../components/Dashboard/TrustScoreBadge';
import { CopyHandoffButton } from '../components/MyStuff/CopyHandoffButton';
import { IconBell, IconChevron, IconEdit, IconSend, IconTrash } from '../components/shared/Icons';

export default function ItemDetailPage() {
  const { itemId = '' } = useParams();
  const nav = useNavigate();
  const { state, currentUser, userName } = useStore();
  const toast = useToast();
  const ui = useUi();
  const [confirmDel, setConfirmDel] = useState(false);
  const item = state.items.find((i) => i.id === itemId);

  const back = () => (window.history.length > 1 ? nav(-1) : nav(ROUTES.browse));

  if (!item) {
    return (
      <div className="rounded-2xl border border-dashed border-border">
        <EmptyState title="This item is gone" text="It may have been deleted by its owner." action={<Button onClick={() => nav(ROUTES.browse)}>Back to Browse</Button>} />
      </div>
    );
  }

  const me = currentUser?.id ?? '';
  const status = getItemStatus(item.id, state);
  const active = getActiveLoanForItem(item.id, state);
  const isOwner = item.ownerId === me;
  const onWaitlist = state.waitlist.some((w) => w.itemId === item.id && w.userId === me);
  const waitCount = state.waitlist.filter((w) => w.itemId === item.id).length;
  const myPending = state.requests.some((r) => r.itemId === item.id && r.borrowerId === me && r.status === 'pending');
  const pendingCount = state.requests.filter((r) => r.itemId === item.id && r.status === 'pending').length;
  const history = state.loans.filter((l) => l.itemId === item.id).sort((a, b) => b.lentAt.localeCompare(a.lentAt));
  const similar = state.items.filter((i) => i.category === item.category && i.id !== item.id).slice(0, 4);
  const owner = state.users.find((u) => u.id === item.ownerId);
  const lentOut = status === 'lent' || status === 'overdue';

  const actions = isOwner ? (
    <>
      <Button variant="ghost" onClick={() => ui.openEditItem(item.id)}><IconEdit size={16} />Edit</Button>
      <Button variant="danger" onClick={() => setConfirmDel(true)}><IconTrash size={16} />Delete</Button>
      {active && <CopyHandoffButton loan={active} size="md" />}
    </>
  ) : lentOut ? (
    <Button
      variant={onWaitlist ? 'ghost' : 'soft'}
      onClick={() => toast.report(onWaitlist ? leaveWaitlist(item.id, me) : joinWaitlist(item.id, me), onWaitlist ? 'Left the waitlist' : "You're on the waitlist")}
    >
      <IconBell size={16} />{onWaitlist ? 'Leave waitlist' : `Join waitlist${waitCount ? ` (${waitCount} waiting)` : ''}`}
    </Button>
  ) : myPending ? (
    <span className="inline-flex min-h-10 items-center rounded-lg bg-pending-bg px-4 text-sm font-semibold text-pending">Request pending with {userName(item.ownerId)}</span>
  ) : (
    <Button onClick={() => ui.openRequest(item.id)}><IconSend size={16} />Request to borrow</Button>
  );

  return (
    <div className="flex flex-col gap-6 pb-24 md:pb-0">
      <button type="button" onClick={back} className="inline-flex w-fit items-center gap-1 text-sm font-semibold text-muted hover:text-fg">
        <IconChevron size={16} className="rotate-90" />Back
      </button>

      <div data-stagger className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="relative">
          <CategoryTile category={item.category} photo={item.photoDataUrl} className="h-64 sm:h-80" />
          <div className="absolute right-3 top-3"><FavoriteButton itemId={item.id} /></div>
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={status} />
              <span className="text-sm text-muted">{item.category}</span>
            </div>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-fg sm:text-3xl">{item.name}</h2>
            {item.description && <p className="mt-2 text-sm text-muted">{item.description}</p>}
          </div>

          <Link to={userPath(item.ownerId)} className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3 hover:border-primary">
            <Avatar id={item.ownerId} name={userName(item.ownerId)} />
            <div className="min-w-0 flex-1 text-sm">
              <p className="text-muted">Owner</p>
              <p className="font-semibold text-fg">{isOwner ? 'You' : userName(item.ownerId)}{owner?.campusTag ? ` · ${owner.campusTag}` : ''}</p>
            </div>
            <TrustScoreBadge userId={item.ownerId} />
          </Link>

          {active ? (
            <div className={`rounded-xl border p-4 ${status === 'overdue' ? 'border-overdue bg-overdue-bg' : 'border-lent bg-lent-bg'}`}>
              <p className={`text-sm font-semibold ${status === 'overdue' ? 'text-overdue' : 'text-lent'}`}>With {active.borrowerId === me ? 'you' : userName(active.borrowerId)}</p>
              <p className={`text-sm ${status === 'overdue' ? 'text-overdue' : 'text-lent'}`}>Due {formatDate(active.dueDate)} · {relativeDue(active.dueDate)}</p>
            </div>
          ) : (
            <p className="rounded-xl border border-available bg-available-bg p-4 text-sm font-semibold text-available">
              {pendingCount ? `Available · ${pendingCount} pending ${pendingCount === 1 ? 'request' : 'requests'}` : 'Available to borrow now'}
            </p>
          )}

          <div className="hidden flex-wrap gap-2 md:flex">{actions}</div>

          <dl className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-border bg-surface p-3"><dt className="text-xs text-muted">Times lent</dt><dd className="text-xl font-bold tabular-nums text-fg">{history.length}</dd></div>
            <div className="rounded-xl border border-border bg-surface p-3"><dt className="text-xs text-muted">Waitlist</dt><dd className="text-xl font-bold tabular-nums text-fg">{waitCount}</dd></div>
            <div className="rounded-xl border border-border bg-surface p-3"><dt className="text-xs text-muted">Listed</dt><dd className="text-sm font-semibold text-fg">{timeAgo(item.createdAt)}</dd></div>
          </dl>
        </div>
      </div>

      <section data-stagger className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <h3 className="text-base font-semibold text-fg">Loan history</h3>
        {history.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Never borrowed yet. Be the first.</p>
        ) : (
          <ol className="mt-4 border-l-2 border-border pl-5">
            {history.map((l) => {
              const late = l.returnedAt ? toLocalYYYYMMDD(new Date(l.returnedAt)) > l.dueDate : false;
              const t = getTrustScore(l.borrowerId, state);
              return (
                <li key={l.id} className="relative mb-5 last:mb-0">
                  <span className={`absolute -left-[27px] top-1 size-3.5 rounded-full border-2 border-surface ${!l.returnedAt ? 'bg-lent' : late ? 'bg-overdue' : 'bg-available'}`} />
                  <Link to={userPath(l.borrowerId)} className="text-sm font-semibold text-fg hover:underline">{userName(l.borrowerId)}</Link>
                  <p className="text-xs text-muted">Lent {timeAgo(l.lentAt)} · due {formatDate(l.dueDate)}</p>
                  <p className={`text-xs font-semibold ${!l.returnedAt ? 'text-lent' : late ? 'text-overdue' : 'text-available'}`}>
                    {!l.returnedAt ? 'Still out' : late ? 'Returned late' : 'Returned on time'}
                  </p>
                  {t.score !== null && <span className="sr-only">Trust {t.score}%</span>}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {similar.length > 0 && (
        <section data-stagger>
          <h3 className="mb-3 text-base font-semibold text-fg">More in {item.category}</h3>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {similar.map((s) => (
              <li key={s.id}>
                <Link to={itemPath(s.id)} className="bb-card block rounded-2xl border border-border bg-bg p-2">
                  <CategoryTile category={s.category} photo={s.photoDataUrl} className="h-24" />
                  <p className="mt-2 line-clamp-1 px-1 text-sm font-semibold text-fg">{s.name}</p>
                  <div className="px-1 pb-1"><StatusBadge status={getItemStatus(s.id, state)} /></div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Sticky action bar (mobile) */}
      <div className="fixed inset-x-0 bottom-[68px] z-30 flex gap-2 border-t border-border bg-bg/95 p-3 backdrop-blur md:hidden [&>*]:flex-1">{actions}</div>

      <ConfirmDialog
        open={confirmDel}
        onClose={() => setConfirmDel(false)}
        title={`Delete ${item.name}?`}
        message={active ? 'It is lent out right now. Mark it returned first, then delete it.' : 'Pending requests and waitlist entries for it are removed too.'}
        confirmLabel="Delete item"
        danger
        onConfirm={() => { if (toast.report(deleteItem(item.id), `Deleted ${item.name}`)) nav(ROUTES.browse); }}
      />
    </div>
  );
}
