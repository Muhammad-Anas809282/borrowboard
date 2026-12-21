// ⚠ STAND-IN BROWSE (upgraded for the live demo) — Okasha owns src/pages/BrowsePage.* and src/components/Browse/*.
// Okasha's version wins on merge unless Anas decides otherwise.
import { useMemo, useState } from 'react';
import { CATEGORIES, type Category } from '../types/borrowboard';
import { getActiveLoanForItem, getItemStatus, useStore } from '../store';
import { relativeDue } from '../lib/dates';
import { StatusBadge } from '../components/StatusBadge';
import { Avatar } from '../components/shared/Avatar';
import { CategoryIcon, CategoryTile } from '../components/shared/CategoryTile';
import { EmptyState } from '../components/shared/EmptyState';
import { Button } from '../components/shared/Modal';
import { CountUp } from '../components/shared/motion';
import { useUi } from '../components/shared/UiProvider';
import { IconEdit, IconPlus, IconSearch, IconSend, IconX } from '../components/shared/Icons';

type Sort = 'newest' | 'az' | 'popular';

export default function BrowsePage() {
  const { state, currentUser, userName } = useStore();
  const ui = useUi();
  const me = currentUser?.id ?? '';
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Category | ''>('');
  const [availOnly, setAvailOnly] = useState(false);
  const [sort, setSort] = useState<Sort>('newest');

  const borrowCount = useMemo(() => {
    const m = new Map<string, number>();
    state.loans.forEach((l) => m.set(l.itemId, (m.get(l.itemId) ?? 0) + 1));
    return m;
  }, [state.loans]);

  const statusOf = (id: string) => getItemStatus(id, state);
  const available = state.items.filter((i) => statusOf(i.id) === 'available').length;
  const out = state.items.filter((i) => ['lent', 'overdue'].includes(statusOf(i.id))).length;

  const items = state.items
    .filter((i) => {
      if (q.trim() && !i.name.toLowerCase().includes(q.trim().toLowerCase())) return false;
      if (cat && i.category !== cat) return false;
      if (availOnly && statusOf(i.id) !== 'available') return false;
      return true;
    })
    .sort((a, b) =>
      sort === 'az' ? a.name.localeCompare(b.name)
      : sort === 'popular' ? (borrowCount.get(b.id) ?? 0) - (borrowCount.get(a.id) ?? 0)
      : b.createdAt.localeCompare(a.createdAt),
    );

  const filtered = q || cat || availOnly;

  return (
    <div className="flex flex-col gap-6">
      <section data-stagger className="grid gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-6">
        <div>
          <p className="text-sm font-semibold text-primary">Campus lending board</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-fg sm:text-3xl">Borrow it, use it, bring it back.</h2>
          <p className="mt-2 max-w-xl text-sm text-muted">Find what classmates are lending, request it with a return date, and everyone sees who has what.</p>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          {[{ v: state.items.length, l: 'Items' }, { v: available, l: 'Available' }, { v: out, l: 'Out now' }].map((s) => (
            <div key={s.l} className="rounded-xl border border-border bg-bg px-4 py-3">
              <CountUp value={s.v} className="block text-2xl font-bold tabular-nums text-fg" />
              <span className="text-xs text-muted">{s.l}</span>
            </div>
          ))}
        </div>
      </section>

      <section data-stagger className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative flex-1">
            <IconSearch size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by name…"
              aria-label="Search"
              className="min-h-11 w-full rounded-xl border border-border bg-bg pl-10 pr-10 text-sm text-fg placeholder:text-muted focus-visible:outline-2 focus-visible:outline-primary"
            />
            {q && <button type="button" onClick={() => setQ('')} aria-label="Clear search" className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted hover:text-fg"><IconX size={16} /></button>}
          </label>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort" className="min-h-11 rounded-xl border border-border bg-bg px-3 text-sm text-fg">
            <option value="newest">Newest first</option>
            <option value="az">Name A–Z</option>
            <option value="popular">Most borrowed</option>
          </select>
          <button
            type="button"
            role="switch"
            aria-checked={availOnly}
            onClick={() => setAvailOnly((v) => !v)}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors ${availOnly ? 'border-available bg-available-bg text-available' : 'border-border bg-bg text-fg hover:border-primary'}`}
          >
            <span className={`relative h-5 w-9 rounded-full transition-colors ${availOnly ? 'bg-available' : 'bg-border'}`}>
              <span className={`absolute top-0.5 size-4 rounded-full bg-bg transition-all ${availOnly ? 'left-4.5' : 'left-0.5'}`} />
            </span>
            Available now
          </button>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          <button type="button" onClick={() => setCat('')} aria-pressed={cat === ''} className={`min-h-9 rounded-full border px-3.5 text-sm font-medium ${cat === '' ? 'border-primary bg-primary text-on-primary' : 'border-border bg-bg text-fg hover:border-primary'}`}>All</button>
          {CATEGORIES.map((c) => (
            <button key={c} type="button" onClick={() => setCat(cat === c ? '' : c)} aria-pressed={cat === c} className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium ${cat === c ? 'border-primary bg-primary text-on-primary' : 'border-border bg-bg text-fg hover:border-primary'}`}>
              <CategoryIcon category={c} size={14} />{c}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">{items.length} of {state.items.length} items{filtered ? ' match your filters' : ''}</p>
      </section>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border">
          <EmptyState
            title={filtered ? 'Nothing matches those filters' : 'No items yet'}
            text={filtered ? 'Try another category or clear the search.' : 'Be the first to list something to lend.'}
            action={filtered ? <Button variant="ghost" onClick={() => { setQ(''); setCat(''); setAvailOnly(false); }}>Clear filters</Button> : <Button onClick={ui.openAddItem}><IconPlus size={16} />List an item</Button>}
          />
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((i) => {
            const status = statusOf(i.id);
            const mine = i.ownerId === me;
            const loan = getActiveLoanForItem(i.id, state);
            const myPending = state.requests.some((r) => r.itemId === i.id && r.borrowerId === me && r.status === 'pending');
            return (
              <li key={i.id} data-stagger data-item={i.name} className="bb-card group flex flex-col overflow-hidden rounded-2xl border border-border bg-bg">
                <button type="button" onClick={() => ui.openItem(i.id)} className="block p-3 pb-0 text-left" aria-label={`View ${i.name}`}>
                  <div className="relative">
                    <CategoryTile category={i.category} photo={i.photoDataUrl} className="h-36" />
                    <span className="absolute right-2 top-2"><StatusBadge status={status} /></span>
                  </div>
                </button>
                <div className="flex flex-1 flex-col gap-3 p-4">
                  <button type="button" onClick={() => ui.openItem(i.id)} className="text-left">
                    <h3 className="line-clamp-1 text-base font-semibold text-fg group-hover:underline">{i.name}</h3>
                    <p className="text-xs text-muted">{i.category}{borrowCount.get(i.id) ? ` · borrowed ${borrowCount.get(i.id)}×` : ''}</p>
                  </button>
                  <div className="flex items-center gap-2 text-sm">
                    <Avatar id={i.ownerId} name={userName(i.ownerId)} size="sm" />
                    <span className="truncate text-muted">{mine ? 'You' : userName(i.ownerId)}</span>
                  </div>
                  {loan && (
                    <p className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${status === 'overdue' ? 'bg-overdue-bg text-overdue' : 'bg-lent-bg text-lent'}`}>
                      With {loan.borrowerId === me ? 'you' : userName(loan.borrowerId)} · {relativeDue(loan.dueDate)}
                    </p>
                  )}
                  <div className="mt-auto flex gap-2">
                    {mine ? (
                      <>
                        <Button size="sm" variant="ghost" onClick={() => ui.openEditItem(i.id)}><IconEdit size={14} />Edit</Button>
                        <Button size="sm" variant="ghost" onClick={() => ui.openItem(i.id)}>Details</Button>
                      </>
                    ) : loan ? (
                      <Button size="sm" variant="soft" onClick={() => ui.openItem(i.id)} title="Lent out: join the waitlist">Lent out · waitlist</Button>
                    ) : myPending ? (
                      <span className="text-xs font-medium text-pending">Your request is pending</span>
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
