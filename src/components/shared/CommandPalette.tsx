import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getItemStatus, switchUser, useStore } from '../../store';
import { ROUTES } from '../../routes';
import { StatusBadge } from '../StatusBadge';
import { Avatar } from './Avatar';
import { CategoryIcon } from './CategoryTile';
import { useUi } from './UiProvider';
import { useToast } from './Toast';
import { IconChart, IconGrid, IconPlus, IconSearch, IconUser } from './Icons';

type Entry = { id: string; group: string; label: string; sub?: string; icon: React.ReactNode; right?: React.ReactNode; run: () => void };

/** Ctrl/Cmd + K: jump to items, users and pages. */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, userName } = useStore();
  const nav = useNavigate();
  const ui = useUi();
  const toast = useToast();
  const [q, setQ] = useState('');
  const [idx, setIdx] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => { if (open) { setQ(''); setIdx(0); setTimeout(() => input.current?.focus(), 10); } }, [open]);

  const entries = useMemo<Entry[]>(() => {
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
    const users: Entry[] = state.users.map((u) => ({
      id: `u-${u.id}`, group: 'Switch user', label: u.name, sub: u.campusTag, icon: <Avatar id={u.id} name={u.name} size="sm" />,
      run: () => { switchUser(u.id); toast.push(`Now acting as ${u.name}`, 'info'); },
    }));
    const all = [...pages, ...items, ...users];
    const t = q.trim().toLowerCase();
    return t ? all.filter((e) => `${e.label} ${e.sub ?? ''}`.toLowerCase().includes(t)).slice(0, 30) : [...pages, ...items.slice(0, 6), ...users.slice(0, 4)];
  }, [q, state, nav, ui, toast, userName]);

  if (!open) return null;

  const run = (e?: Entry) => { if (!e) return; onClose(); e.run(); };
  let lastGroup = '';

  return (
    <div className="fixed inset-0 z-[55] flex items-start justify-center px-4 pt-[12vh]">
      <div className="absolute inset-0 bg-fg/40" onClick={onClose} aria-hidden="true" />
      <div className="bb-pop relative w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-bg shadow-2xl" role="dialog" aria-modal="true" aria-label="Command palette">
        <div className="flex items-center gap-3 border-b border-border px-4">
          <IconSearch size={18} className="text-muted" />
          <input
            ref={input}
            value={q}
            onChange={(e) => { setQ(e.target.value); setIdx(0); }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setIdx((i) => Math.min(i + 1, entries.length - 1)); }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
              else if (e.key === 'Enter') { e.preventDefault(); run(entries[idx]); }
              else if (e.key === 'Escape') onClose();
            }}
            placeholder="Search items, people, pages…"
            className="h-14 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-muted"
            aria-label="Search"
          />
          <kbd className="rounded border border-border px-1.5 py-0.5 text-xs text-muted">Esc</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2" role="listbox">
          {entries.length === 0 && <li className="p-6 text-center text-sm text-muted">No matches for "{q}"</li>}
          {entries.map((e, i) => {
            const header = e.group !== lastGroup ? e.group : null;
            lastGroup = e.group;
            return (
              <li key={e.id}>
                {header && <p className="px-2 pb-1 pt-2 text-xs font-semibold uppercase tracking-wide text-muted">{header}</p>}
                <button
                  type="button"
                  role="option"
                  aria-selected={i === idx}
                  onMouseEnter={() => setIdx(i)}
                  onClick={() => run(e)}
                  className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left ${i === idx ? 'bg-surface' : ''}`}
                >
                  <span className="grid size-8 place-items-center rounded-lg border border-border bg-bg text-muted">{e.icon}</span>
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
      </div>
    </div>
  );
}
