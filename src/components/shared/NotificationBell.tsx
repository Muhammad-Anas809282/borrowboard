import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../store';
import { getNotices } from '../../lib/activity';
import { relativeDue } from '../../lib/dates';
import { ROUTES } from '../../routes';
import { IconAlert, IconBell, IconClock, IconInbox } from './Icons';

const SEEN_KEY = 'borrowboard_seen_v1';

function readSeen(): Record<string, string[]> {
  try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? '{}'); } catch { return {}; }
}

export function NotificationBell() {
  const { state, currentUser, userName, itemName } = useStore();
  const nav = useNavigate();
  const me = currentUser?.id ?? '';
  const notices = getNotices(state, me);
  const [seen, setSeen] = useState<Record<string, string[]>>(readSeen);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const seenSet = new Set(seen[me] ?? []);
  const unread = notices.filter((n) => !seenSet.has(n.id)).length;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && unread) {
      const s = { ...seen, [me]: notices.map((n) => n.id) };
      setSeen(s);
      try { localStorage.setItem(SEEN_KEY, JSON.stringify(s)); } catch { /* ignore */ }
    }
  };

  const meta = {
    overdue: { Icon: IconAlert, cls: 'bg-overdue-bg text-overdue' },
    request: { Icon: IconInbox, cls: 'bg-pending-bg text-pending' },
    dueSoon: { Icon: IconClock, cls: 'bg-lent-bg text-lent' },
  } as const;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        aria-expanded={open}
        className="relative grid size-10 place-items-center rounded-lg border border-border bg-surface text-fg hover:border-primary focus-visible:outline-2 focus-visible:outline-primary"
      >
        <IconBell size={18} />
        {unread > 0 && <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-overdue px-1 text-[10px] font-bold text-bg">{unread}</span>}
      </button>
      {open && (
        <div className="bb-pop absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border border-border bg-bg shadow-xl">
          <p className="border-b border-border px-4 py-2.5 text-sm font-semibold text-fg">Notifications</p>
          {notices.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted">You're all caught up.</p>
          ) : (
            <ul className="max-h-96 overflow-y-auto">
              {notices.map((n) => {
                const { Icon, cls } = meta[n.kind];
                const text =
                  n.kind === 'request' ? `${userName(n.otherId)} wants to borrow ${itemName(n.itemId)}`
                  : n.kind === 'overdue' ? `${itemName(n.itemId)} is overdue`
                  : `${itemName(n.itemId)} is due soon`;
                return (
                  <li key={n.id}>
                    <button type="button" onClick={() => { setOpen(false); nav(ROUTES.myStuff); }} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-surface">
                      <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${cls}`}><Icon size={16} /></span>
                      <span className="min-w-0">
                        <span className="block text-sm text-fg">{text}</span>
                        {n.dueDate && <span className="block text-xs text-muted">{relativeDue(n.dueDate)}{n.kind !== 'request' ? ` · with ${userName(n.otherId)}` : ''}</span>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
