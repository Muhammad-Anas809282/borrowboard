// ⚠ STAND-IN BROWSE (upgraded for the live demo). Data comes from Okasha's store through src/store.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES, type Category, type ComputedItemStatus } from '../types/borrowboard';
import { getActiveLoanForItem, getItemStatus, useStore } from '../store';
import { relativeDue } from '../lib/dates';
import { useFavorites } from '../lib/favorites';
import { itemPath } from '../routes';
import { StatusBadge } from '../components/StatusBadge';
import { Avatar } from '../components/shared/Avatar';
import { CategoryIcon, CategoryTile } from '../components/shared/CategoryTile';
import { EmptyState } from '../components/shared/EmptyState';
import { Button } from '../components/shared/Modal';
import { Dropdown } from '../components/shared/Dropdown';
import { FavoriteButton } from '../components/shared/FavoriteButton';
import { CountUp } from '../components/shared/motion';
import { useUi } from '../components/shared/UiProvider';
import { IconEdit, IconPlus, IconSearch, IconSend, IconX } from '../components/shared/Icons';

type Sort = 'newest' | 'az' | 'popular' | 'due';
type StatusFilter = 'all' | ComputedItemStatus;

const chip = (on: boolean) =>
  `inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-medium transition-colors ${on ? 'border-primary bg-primary text-on-primary' : 'border-border bg-bg text-fg hover:border-primary'}`;

export default function BrowsePage() {
  const { state, currentUser, userName } = useStore();
  const ui = useUi();
  const me = currentUser?.id ?? '';
  const favs = useFavorites(me);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Category | ''>('');
  const [availOnly, setAvailOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [sort, setSort] = useState<Sort>('newest');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [owner, setOwner] = useState('all');

  const borrowCount = useMemo(() => {
    const m = new Map<string, number>();
    state.loans.forEach((l) => m.set(l.itemId, (m.get(l.itemId) ?? 0) + 1));
    return m;
  }, [state.loans]);

  const statusOf = (id: string) => getItemStatus(id, state);
  // Requestable = no active loan (available, or available with requests pending).
  const requestable = (id: string) => !getActiveLoanForItem(id, state);
  const available = state.items.filter((i) => requestable(i.id)).length;
  const out = state.items.filter((i) => ['lent', 'overdue'].includes(statusOf(i.id))).length;
  const overdueN = state.items.filter((i) => statusOf(i.id) === 'overdue').length;

  const items = state.items
    .filter((i) => {
      if (q.trim() && !i.name.toLowerCase().includes(q.trim().toLowerCase())) return false;
      if (cat && i.category !== cat) return false;
      if (availOnly && !requestable(i.id)) return false;
      if (savedOnly && !favs.has(i.id)) return false;
      if (status !== 'all' && statusOf(i.id) !== status) return false;
      if (owner !== 'all' && i.ownerId !== owner) return false;
      return true;
    })
    .sort((a, b) => {
      if (sort === 'az') return a.name.localeCompare(b.name);
      if (sort === 'popular') return (borrowCount.get(b.id) ?? 0) - (borrowCount.get(a.id) ?? 0);
      if (sort === 'due') {
        const da = getActiveLoanForItem(a.id, state)?.dueDate ?? '9999';
        const db = getActiveLoanForItem(b.id, state)?.dueDate ?? '9999';
        return da.localeCompare(db);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });

  const filtered = !!(q || cat || availOnly || savedOnly || status !== 'all' || owner !== 'all');
  const clear = () => { setQ(''); setCat(''); setAvailOnly(false); setSavedOnly(false); setStatus('all'); setOwner('all'); };

  return (
    <div className="flex flex-col gap-8">
      <section data-stagger className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
        <div className="max-w-xl">
          <p className="text-sm font-medium text-primary">Campus lending board</p>
          <h2 className="mt-2 text-balance text-3xl font-semibold leading-[1.1] tracking-tight text-fg sm:text-4xl">Borrow it, use it, bring it back.</h2>
          <p className="mt-3 text-pretty text-[15px] leading-relaxed text-muted">See what classmates lend, ask with a return date, and everyone can see who has what and when it is due.</p>
        </div>
        <dl className="flex gap-6 md:gap-8">
          {[{ v: state.items.length, l: 'Items' }, { v: available, l: 'Available' }, { v: out, l: 'Out now' }, { v: overdueN, l: 'Overdue' }].map((s) => (
            <div key={s.l}>
              <dd><CountUp value={s.v} className="block text-3xl font-semibold tabular-nums tracking-tight text-fg" /></dd>
              <dt className="text-xs text-muted">{s.l}</dt>
            </div>
          ))}
        </dl>
      </section>

      <section data-stagger className="flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-2 md:grid-cols-[1fr_180px_180px_200px]">
          <label className="relative col-span-3 md:col-span-1">
            <span className="sr-only">Search by name</span>
            <IconSearch size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter by name"
              aria-label="Search"
              className="min-h-11 w-full rounded-xl border border-border bg-bg pl-11 pr-10 text-sm text-fg placeholder:text-muted focus:border-primary focus:outline-none"
            />
            {q && <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="absolute right-1.5 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:text-fg"><IconX size={16} /></button>}
          </label>
          <Dropdown ariaLabel="Status" value={status} onChange={(v) => setStatus(v as StatusFilter)} options={[
            { value: 'all', label: 'Any status' }, { value: 'available', label: 'Available' }, { value: 'pending', label: 'Pending' },
            { value: 'lent', label: 'Lent out' }, { value: 'overdue', label: 'Overdue' },
          ]} />
          <Dropdown ariaLabel="Owner" value={owner} onChange={setOwner} options={[
            { value: 'all', label: 'Any owner' },
            ...state.users.map((u) => ({ value: u.id, label: u.id === me ? `${u.name} (you)` : u.name, hint: u.campusTag, icon: <Avatar id={u.id} name={u.name} size="sm" /> })),
          ]} />
          <Dropdown ariaLabel="Sort" value={sort} onChange={(v) => setSort(v as Sort)} options={[
            { value: 'newest', label: 'Newest first' }, { value: 'az', label: 'Name A to Z' },
            { value: 'popular', label: 'Most borrowed' }, { value: 'due', label: 'Due back soonest' },
          ]} />
        </div>

        <div className="bb-noscroll -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Filter by category">
          <button type="button" onClick={() => setCat('')} aria-pressed={cat === ''} className={chip(cat === '')}>All</button>
          {CATEGORIES.map((c) => (
            <button key={c} type="button" onClick={() => setCat(cat === c ? '' : c)} aria-pressed={cat === c} className={chip(cat === c)}>
              <CategoryIcon category={c} size={15} />{c}
            </button>
          ))}
          <span className="mx-1 hidden w-px self-stretch bg-border sm:block" aria-hidden="true" />
          <button type="button" role="switch" aria-checked={availOnly} onClick={() => setAvailOnly((v) => !v)} className={chip(availOnly)} aria-label="Available now" title="Items you can request right now (not lent out). Items with pending requests are included.">Available now</button>
          <button type="button" aria-pressed={savedOnly} onClick={() => setSavedOnly((v) => !v)} className={chip(savedOnly)}>Saved{favs.size ? ` (${favs.size})` : ''}</button>
        </div>

        <div className="flex items-center justify-between text-xs text-muted">
          <span>{items.length} of {state.items.length} items</span>
          {filtered && <button type="button" onClick={clear} className="font-semibold text-primary hover:underline">Clear filters</button>}
        </div>
      </section>

      {items.length === 0 ? (
        <div className="rounded-2xl bg-surface">
          <EmptyState
            title={filtered ? 'Nothing matches those filters' : 'No items yet'}
            text={filtered ? 'Try another category or clear the filters.' : 'Be the first to list something to lend.'}
            action={filtered ? <Button variant="ghost" onClick={clear}>Clear filters</Button> : <Button onClick={ui.openAddItem}><IconPlus size={16} />List an item</Button>}
          />
        </div>
      ) : (
        <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((i) => {
            const st = statusOf(i.id);
            const mine = i.ownerId === me;
            const loan = getActiveLoanForItem(i.id, state);
            const myPending = state.requests.some((r) => r.itemId === i.id && r.borrowerId === me && r.status === 'pending');
            const pendingN = state.requests.filter((r) => r.itemId === i.id && r.status === 'pending').length;
            return (
              <li key={i.id} data-stagger data-item={i.name} className="group flex flex-col">
                <div className="relative">
                  <Link to={itemPath(i.id)} aria-label={`View ${i.name}`} className="block overflow-hidden rounded-2xl">
                    <CategoryTile category={i.category} photo={i.photoDataUrl} className="h-44 transition-transform duration-300 group-hover:scale-[1.03]" />
                  </Link>
                  <span className="absolute left-3 top-3"><StatusBadge status={st} /></span>
                  <span className="absolute right-3 top-3"><FavoriteButton itemId={i.id} /></span>
                </div>
                <div className="flex flex-1 flex-col gap-2 pt-3">
                  <div className="flex items-start justify-between gap-3">
                    <Link to={itemPath(i.id)} className="min-w-0">
                      <h3 className="line-clamp-1 text-base font-semibold tracking-tight text-fg group-hover:underline">{i.name}</h3>
                    </Link>
                    {borrowCount.get(i.id) ? <span className="shrink-0 text-xs tabular-nums text-muted">{borrowCount.get(i.id)}× lent</span> : null}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted">
                    <Avatar id={i.ownerId} name={userName(i.ownerId)} size="sm" />
                    <span className="truncate">{mine ? 'You' : userName(i.ownerId)} · {i.category}</span>
                  </div>
                  {loan && (
                    <p className={`text-xs font-medium ${st === 'overdue' ? 'text-overdue' : 'text-lent'}`}>
                      With {loan.borrowerId === me ? 'you' : userName(loan.borrowerId)} · {relativeDue(loan.dueDate)}
                    </p>
                  )}
                  {!loan && pendingN > 0 && (
                    <p className="text-xs font-medium text-pending">
                      {pendingN} {pendingN === 1 ? 'request' : 'requests'} pending · {mine ? 'review in My Stuff' : 'you can still request it'}
                    </p>
                  )}
                  <div className="mt-auto flex gap-2 pt-1">
                    {mine ? (
                      <>
                        <Button size="sm" variant="ghost" onClick={() => ui.openEditItem(i.id)}><IconEdit size={14} />Edit</Button>
                        <Button size="sm" variant="ghost" onClick={() => ui.openItem(i.id)}>Details</Button>
                      </>
                    ) : loan ? (
                      <Button size="sm" variant="soft" onClick={() => ui.openItem(i.id)} title="Lent out: open to join the waitlist">Lent out · join waitlist</Button>
                    ) : myPending ? (
                      <span className="inline-flex min-h-9 items-center text-xs font-semibold text-pending">Your request is pending</span>
                    ) : (
                      <Button size="sm" onClick={() => ui.openRequest(i.id)}><IconSend size={14} />Request</Button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
