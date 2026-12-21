import { Link, useParams } from 'react-router-dom';
import { getItemStatus, getTrustScore, switchUser, useStore } from '../store';
import { formatDate, toLocalYYYYMMDD } from '../lib/dates';
import { itemPath } from '../routes';
import { StatusBadge } from '../components/StatusBadge';
import { Avatar } from '../components/shared/Avatar';
import { CategoryTile } from '../components/shared/CategoryTile';
import { Button } from '../components/shared/Modal';
import { EmptyState } from '../components/shared/EmptyState';
import { CountUp } from '../components/shared/motion';
import { useToast } from '../components/shared/Toast';
import { useUi } from '../components/shared/UiProvider';
import { useFavorites } from '../lib/favorites';
import { TrustScoreBadge } from '../components/Dashboard/TrustScoreBadge';
import { IconSend, IconUser } from '../components/shared/Icons';

export default function ProfilePage() {
  const { userId = '' } = useParams();
  const { state, currentUser, userName, itemName } = useStore();
  const toast = useToast();
  const ui = useUi();
  const user = state.users.find((u) => u.id === userId);
  const saved = useFavorites(userId);

  if (!user) return <EmptyState title="User not found" text="They may have been removed from this browser." />;

  const isMe = currentUser?.id === user.id;
  const trust = getTrustScore(user.id, state);
  const items = state.items.filter((i) => i.ownerId === user.id);
  const borrowHistory = state.loans.filter((l) => l.borrowerId === user.id).sort((a, b) => b.lentAt.localeCompare(a.lentAt));
  const lentCount = state.loans.filter((l) => l.ownerId === user.id).length;
  const savedItems = state.items.filter((i) => saved.has(i.id));

  const stats = [
    { label: 'Items listed', value: items.length },
    { label: 'Times lent out', value: lentCount },
    { label: 'Times borrowed', value: borrowHistory.length },
    { label: 'Returned on time', value: trust.onTime },
  ];

  return (
    <div className="flex flex-col gap-8">
      <section data-stagger className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <Avatar id={user.id} name={user.name} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 className="text-balance text-2xl font-semibold tracking-tight text-fg sm:text-3xl">{user.name}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
            <span>{user.campusTag ?? 'Campus member'}</span>
            <TrustScoreBadge userId={user.id} />
          </p>
        </div>
        {!isMe && (
          <Button variant="ghost" onClick={() => { toast.report(switchUser(user.id), `Now acting as ${user.name}`); }}>
            <IconUser size={16} />Act as {user.name.split(' ')[0]}
          </Button>
        )}
      </section>

      <dl data-stagger className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border md:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-surface p-4">
            <dt className="text-xs text-muted">{s.label}</dt>
            <dd><CountUp value={s.value} className="mt-1 block text-3xl font-semibold tabular-nums tracking-tight text-fg" /></dd>
          </div>
        ))}
      </dl>

      <section data-stagger>
        <h3 className="mb-3 text-lg font-semibold tracking-tight text-fg">{isMe ? 'Your items' : `${user.name.split(' ')[0]}'s items`}</h3>
        {items.length === 0 ? (
          <div className="rounded-2xl bg-surface"><EmptyState compact title="Nothing listed yet" /></div>
        ) : (
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {items.map((i) => (
              <li key={i.id}>
                <Link to={itemPath(i.id)} className="bb-card block rounded-2xl bg-surface p-2">
                  <CategoryTile category={i.category} photo={i.photoDataUrl} className="h-28" />
                  <p className="mt-2 line-clamp-1 px-1 text-sm font-medium text-fg">{i.name}</p>
                  <div className="px-1 pb-1 pt-1"><StatusBadge status={getItemStatus(i.id, state)} /></div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {isMe && (
        <section data-stagger>
          <h3 className="mb-3 text-lg font-semibold tracking-tight text-fg">Saved</h3>
          {savedItems.length === 0 ? (
            <div className="rounded-2xl bg-surface"><EmptyState compact title="No saved items" text="Tap the heart on any item to keep it here." /></div>
          ) : (
            <ul className="flex flex-col divide-y divide-border rounded-2xl bg-surface">
              {savedItems.map((i) => (
                <li key={i.id}>
                  <Link to={itemPath(i.id)} className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-bg">
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-fg">{i.name}</span>
                    <StatusBadge status={getItemStatus(i.id, state)} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section data-stagger>
        <h3 className="mb-3 text-lg font-semibold tracking-tight text-fg">Borrowing history</h3>
        {borrowHistory.length === 0 ? (
          <div className="rounded-2xl bg-surface"><EmptyState compact title="Hasn't borrowed anything yet" /></div>
        ) : (
          <ul className="flex flex-col divide-y divide-border rounded-2xl bg-surface">
            {borrowHistory.map((l) => {
              const late = l.returnedAt ? toLocalYYYYMMDD(new Date(l.returnedAt)) > l.dueDate : false;
              const status = getItemStatus(l.itemId, state);
              const canAskAgain = isMe && l.returnedAt && status === 'available' && state.items.some((i) => i.id === l.itemId);
              return (
                <li key={l.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <Link to={itemPath(l.itemId)} className="text-sm font-medium text-fg hover:underline">{itemName(l.itemId)}</Link>
                    <p className="text-xs text-muted">From {userName(l.ownerId)} · due {formatDate(l.dueDate)}</p>
                  </div>
                  <span className={`text-xs font-semibold ${!l.returnedAt ? 'text-lent' : late ? 'text-overdue' : 'text-available'}`}>
                    {!l.returnedAt ? 'Still out' : late ? 'Returned late' : 'Returned on time'}
                  </span>
                  {canAskAgain && <Button size="sm" variant="ghost" onClick={() => ui.openRequest(l.itemId)}><IconSend size={14} />Request again</Button>}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
