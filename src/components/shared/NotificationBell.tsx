import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../store';
import { getNotices, timeAgo, type Notice } from '../../lib/activity';
import { relativeDue } from '../../lib/dates';
import { ROUTES, itemPath } from '../../routes';
import { IconAlert, IconBell, IconCheck, IconClock, IconInbox } from './Icons';

const SEEN_KEY = 'borrowboard_seen_v1';

function readSeen(): Record<string, string[]> {
  try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? '{}'); } catch { return {}; }
}

const META = {
  available: { Icon: IconCheck, cls: 'bg-available-bg text-available' },
  overdue: { Icon: IconAlert, cls: 'bg-overdue-bg text-overdue' },
  request: { Icon: IconInbox, cls: 'bg-pending-bg text-pending' },
  dueSoon: { Icon: IconClock, cls: 'bg-lent-bg text-lent' },
} as const;

/** Bell with persistent, per-user notifications: waitlist items back, overdue, incoming requests, due soon. */
export function NotificationBell() {
  const { state, currentUser, userName, itemName } = useStore();
  const nav = useNavigate();
  const me = currentUser?.id ?? '';
  const notices = getNotices(state, me);
  const [seen, setSeen] = useState<Record<string, string[]>>(readSeen);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const seenSet = new Set(seen[me] ?? []);
  const unread = notices.filter((n) => !seenSet.has(n.id));
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  const save = (ids: string[]) => {
    const s = { ...seen, [me]: [...new Set([...(seen[me] ?? []), ...ids])] };
    setSeen(s);
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(s)); } catch { /* ignore */ }
  };

  const textOf = (n: Notice) =>
    n.kind === 'available' ? `${itemName(n.itemId)} is available again. You were on the waitlist.`
    : n.kind === 'request' ? `${userName(n.otherId)} wants to borrow ${itemName(n.itemId)}`
    : n.kind === 'overdue' ? `${itemName(n.itemId)} is overdue`
    : `${itemName(n.itemId)} is due soon`;

  const go = (n: Notice) => {
    save([n.id]);
    setOpen(false);
    nav(n.kind === 'request' ? ROUTES.myStuff : itemPath(n.itemId));
  };

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${unread.length ? `, ${unread.length} unread` : ''}`}
        aria-expanded={open}
        className="relative grid size-11 place-items-center rounded-xl border border-border bg-surface text-fg transition-colors hover:border-primary"
      >
        <IconBell size={18} />
        {unread.length > 0 && <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-md bg-overdue px-1 text-[10px] font-semibold tabular-nums text-bg">{unread.length}</span>}
      </button>
      {open && (
        <div className="bb-pop fixed inset-x-3 top-16 z-50 overflow-hidden rounded-2xl border border-border bg-bg shadow-xl md:absolute md:inset-x-auto md:right-0 md:top-full md:mt-2 md:w-96">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="text-sm font-semibold text-fg">Notifications</p>
            {unread.length > 0 && (
              <button type="button" onClick={() => save(notices.map((n) => n.id))} className="min-h-9 text-xs font-semibold text-primary hover:underline">Mark all read</button>
            )}
          </div>
          {notices.length === 0 ? (
            <p className="p-8 text-center text-sm text-muted">You're all caught up.</p>
          ) : (
            <ul className="max-h-[60vh] overflow-y-auto">
              {notices.map((n) => {
                const { Icon, cls } = META[n.kind];
                const isUnread = !seenSet.has(n.id);
                return (
                  <li key={n.id} data-notice={n.kind}>
                    <button type="button" onClick={() => go(n)} className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface ${isUnread ? 'bg-surface' : ''}`}>
                      <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${cls}`}><Icon size={16} /></span>
                      <span className="min-w-0 flex-1">
                        <span className={`block text-sm text-fg ${isUnread ? 'font-semibold' : ''}`}>{textOf(n)}</span>
                        <span className="block text-xs text-muted">
                          {n.kind === 'available' ? `Returned to ${userName(n.otherId)} ${timeAgo(n.at)}` : n.dueDate ? `${relativeDue(n.dueDate)}${n.kind !== 'request' ? ` · with ${userName(n.otherId)}` : ''}` : ''}
                        </span>
                      </span>
                      {isUnread && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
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
