import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { getItemStatus, switchUser, useStore } from '../../store';
import { ROUTES, userPath } from '../../routes';
import { StatusBadge } from '../StatusBadge';
import { Avatar } from './Avatar';
import { CategoryIcon } from './CategoryTile';
import { useUi } from './UiProvider';
import { useToast } from './Toast';
import { IconChart, IconGrid, IconPlus, IconSearch, IconUser } from './Icons';

export type Entry = { id: string; group: string; label: string; sub?: string; icon: ReactNode; right?: ReactNode; run: () => void };

/** Search entries for items, people, pages and actions. Shared by the header search and the mobile palette. */
export function useSearchEntries(q: string): Entry[] {
  const { state, userName } = useStore();
  const nav = useNavigate();
  const ui = useUi();
  const toast = useToast();
  return useMemo<Entry[]>(() => {
    const pages: Entry[] = [
      { id: 'p-browse', group: 'Pages', label: 'Browse items', icon: <IconGrid size={16} />, run: () => nav(ROUTES.browse) },
      { id: 'p-my', group: 'Pages', label: 'My Stuff', icon: <IconUser size={16} />, run: () => nav(ROUTES.myStuff) },
      { id: 'p-dash', group: 'Pages', label: 'Dashboard', icon: <IconChart size={16} />, run: () => nav(ROUTES.dashboard) },
      { id: 'a-add', group: 'Actions', label: 'List a new item', icon: <IconPlus size={16} />, run: () => ui.openAddItem() },
    ];
    const items: Entry[] = state.items.map((i) => ({
      id: `i-${i.id}`, group: 'Items', label: i.name, sub: `${i.category} · ${userName(i.ownerId)}`,
      icon: <CategoryIcon category={i.category} />, right: <StatusBadge status={getItemStatus(i.id, state)} />, run: () => ui.openItem(i.id),
    }));
    const people: Entry[] = state.users.map((u) => ({
      id: `u-${u.id}`, group: 'People', label: u.name, sub: u.campusTag ? `${u.campusTag} · view profile` : 'View profile',
      icon: <Avatar id={u.id} name={u.name} size="sm" />, run: () => nav(userPath(u.id)),
    }));
    const switches: Entry[] = state.users.map((u) => ({
      id: `s-${u.id}`, group: 'Switch user', label: `Act as ${u.name}`, icon: <Avatar id={u.id} name={u.name} size="sm" />,
      run: () => { switchUser(u.id); toast.push(`Now acting as ${u.name}`, 'info'); },
    }));
    const t = q.trim().toLowerCase();
    if (!t) return [...pages, ...items.slice(0, 5)];
    return [...items, ...people, ...pages, ...switches].filter((e) => `${e.label} ${e.sub ?? ''}`.toLowerCase().includes(t)).slice(0, 24);
  }, [q, state, nav, ui, toast, userName]);
}

export function SearchResults({ entries, idx, setIdx, run, q }: { entries: Entry[]; idx: number; setIdx: (i: number) => void; run: (e: Entry) => void; q: string }) {
  let last = '';
  return (
    <ul className="max-h-[60vh] overflow-y-auto p-2" role="listbox" aria-label="Search results">
      {entries.length === 0 && <li className="p-6 text-center text-sm text-muted">No matches for “{q}”</li>}
      {entries.map((e, i) => {
        const header = e.group !== last ? e.group : null;
        last = e.group;
        return (
          <li key={e.id}>
            {header && <p className="px-2 pb-1 pt-3 text-xs font-medium text-muted first:pt-1">{header}</p>}
            <button
              type="button"
              role="option"
              aria-selected={i === idx}
              onMouseEnter={() => setIdx(i)}
              onMouseDown={(ev) => ev.preventDefault()}
              onClick={() => run(e)}
              className={`flex min-h-11 w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors ${i === idx ? 'bg-surface' : ''}`}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-border bg-bg text-muted">{e.icon}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-fg">{e.label}</span>
                {e.sub && <span className="block truncate text-xs text-muted">{e.sub}</span>}
              </span>
              {e.right}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function keyNav(e: React.KeyboardEvent, len: number, idx: number, setIdx: (i: number) => void, onEnter: () => void, onEsc: () => void) {
  if (e.key === 'ArrowDown') { e.preventDefault(); setIdx(Math.min(idx + 1, len - 1)); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx(Math.max(idx - 1, 0)); }
  else if (e.key === 'Enter') { e.preventDefault(); onEnter(); }
  else if (e.key === 'Escape') onEsc();
}

/** Desktop: search bar in the top header with a live results dropdown. Ctrl/Cmd+K focuses it. */
export function HeaderSearch() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const entries = useSearchEntries(q);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current?.focus(); setOpen(true); }
      else if (e.key === '/' && !(e.target as HTMLElement).closest('input, textarea, [contenteditable]')) { e.preventDefault(); input.current?.focus(); setOpen(true); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const run = (e?: Entry) => { if (!e) return; setOpen(false); setQ(''); input.current?.blur(); e.run(); };

  return (
    <div className="relative w-full max-w-xl">
      <IconSearch size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
      <input
        ref={input}
        value={q}
        onChange={(e) => { setQ(e.target.value); setIdx(0); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => keyNav(e, entries.length, idx, setIdx, () => run(entries[idx]), () => { setOpen(false); input.current?.blur(); })}
        placeholder="Search items, people, pages"
        aria-label="Search BorrowBoard"
        role="combobox"
        aria-expanded={open}
        className="h-11 w-full rounded-xl border border-border bg-surface pl-11 pr-20 text-sm text-fg placeholder:text-muted transition-colors focus:border-primary focus:bg-bg focus:outline-none"
      />
      <kbd className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rounded-md border border-border bg-bg px-1.5 py-0.5 text-[11px] font-medium text-muted">Ctrl K</kbd>
      {open && (
        <div className="bb-pop absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-border bg-bg shadow-xl">
          <SearchResults entries={entries} idx={idx} setIdx={setIdx} run={run} q={q} />
        </div>
      )}
    </div>
  );
}

/** Mobile: full-screen search. */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const entries = useSearchEntries(q);

  useEffect(() => { if (open) { setQ(''); setIdx(0); setTimeout(() => input.current?.focus(), 10); } }, [open]);
  if (!open) return null;
  const run = (e?: Entry) => { if (!e) return; onClose(); e.run(); };

  return (
    <div className="bb-pop fixed inset-0 z-[55] flex flex-col bg-bg" role="dialog" aria-modal="true" aria-label="Search">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <IconSearch size={18} className="text-muted" />
        <input
          ref={input}
          value={q}
          onChange={(e) => { setQ(e.target.value); setIdx(0); }}
          onKeyDown={(e) => keyNav(e, entries.length, idx, setIdx, () => run(entries[idx]), onClose)}
          placeholder="Search items, people, pages"
          className="h-12 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-muted"
          aria-label="Search"
        />
        <button type="button" onClick={onClose} className="min-h-11 rounded-lg px-3 text-sm font-semibold text-primary">Cancel</button>
      </div>
      <div className="flex-1 overflow-y-auto"><SearchResults entries={entries} idx={idx} setIdx={setIdx} run={run} q={q} /></div>
    </div>
  );
}
