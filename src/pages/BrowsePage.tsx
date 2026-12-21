// ⚠ STAND-IN BROWSE — Okasha owns src/pages/BrowsePage.* and src/components/Browse/*.
// Minimal list/search/filter/add/edit/delete/request so the Test Calculator gate can run.
import { useState, type FormEvent } from 'react';
import { CATEGORIES, type Category } from '../types/borrowboard';
import { addItem, createRequest, deleteItem, editItem, getItemStatus, useStore } from '../store';
import { addDaysLocal } from '../lib/dates';
import { StatusBadge } from '../components/StatusBadge';

const field = 'min-h-10 rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg';
const btn = 'min-h-9 rounded-lg px-3 py-1.5 text-sm font-semibold';

export default function BrowsePage() {
  const { state, currentUser, userName } = useStore();
  const me = currentUser?.id ?? '';
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Category | ''>('');
  const [availOnly, setAvailOnly] = useState(false);
  const [name, setName] = useState('');
  const [newCat, setNewCat] = useState<Category>('Electronics');
  const [reqFor, setReqFor] = useState<string | null>(null);
  const [due, setDue] = useState(addDaysLocal(7));
  const [msg, setMsg] = useState('');

  const items = state.items.filter((i) => {
    if (q && !i.name.toLowerCase().includes(q.trim().toLowerCase())) return false;
    if (cat && i.category !== cat) return false;
    if (availOnly && getItemStatus(i.id, state) !== 'available') return false;
    return true;
  });

  const add = (e: FormEvent) => {
    e.preventDefault();
    const r = addItem({ name, category: newCat, ownerId: me });
    setMsg(r.ok ? `Listed ${name.trim()}` : r.error ?? '');
    if (r.ok) setName('');
  };

  const request = (itemId: string) => {
    const r = createRequest(itemId, me, due);
    setMsg(r.ok ? 'Request sent. It is pending.' : r.error ?? '');
    if (r.ok) setReqFor(null);
  };

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 py-6">
      <h1 className="text-2xl font-bold text-fg">Browse</h1>

      <form onSubmit={add} className="flex flex-wrap gap-2 rounded-xl border border-border bg-surface p-4">
        <input className={`${field} flex-1`} placeholder="Item name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Item name" />
        <select className={field} value={newCat} onChange={(e) => setNewCat(e.target.value as Category)} aria-label="Category">
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <button type="submit" className={`${btn} bg-primary text-on-primary`}>List item</button>
      </form>

      <div className="flex flex-wrap items-center gap-2">
        <input className={`${field} flex-1`} placeholder="Search by name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        <select className={field} value={cat} onChange={(e) => setCat(e.target.value as Category | '')} aria-label="Filter by category">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm text-fg">
          <input type="checkbox" checked={availOnly} onChange={(e) => setAvailOnly(e.target.checked)} /> Available now
        </label>
      </div>

      {msg && <p className="text-sm text-muted" role="status">{msg}</p>}

      {items.length === 0 ? (
        <p className="rounded-xl border border-border bg-surface p-6 text-center text-sm text-muted">No items match.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((i) => {
            const status = getItemStatus(i.id, state);
            const mineItem = i.ownerId === me;
            const blocked = status === 'lent' || status === 'overdue';
            return (
              <li key={i.id} className="flex flex-col gap-2 rounded-xl border border-border bg-surface p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-fg">{i.name}</span>
                  <StatusBadge status={status} />
                </div>
                <p className="text-sm text-muted">{i.category} · {userName(i.ownerId)}</p>
                {mineItem ? (
                  <div className="flex gap-2">
                    <button className={`${btn} border border-border text-fg`} onClick={() => {
                      const n = window.prompt('New name', i.name);
                      if (n && n.trim()) editItem(i.id, { name: n.trim() });
                    }}>Edit</button>
                    <button className={`${btn} border border-border text-fg`} onClick={() => window.confirm(`Delete ${i.name}?`) && deleteItem(i.id)}>Delete</button>
                  </div>
                ) : blocked ? (
                  <p className="text-sm text-muted">Lent out. Not available to request.</p>
                ) : reqFor === i.id ? (
                  <div className="flex flex-wrap gap-2">
                    {/* no min attribute: past dates allowed */}
                    <input type="date" className={field} value={due} onChange={(e) => setDue(e.target.value)} aria-label="Return date" />
                    <button className={`${btn} bg-primary text-on-primary`} onClick={() => request(i.id)}>Send</button>
                  </div>
                ) : (
                  <button className={`${btn} bg-primary text-on-primary self-start`} onClick={() => setReqFor(i.id)}>Request</button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
