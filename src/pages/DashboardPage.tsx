import { getDashboardStats, getTrustScore, isDueSoon, isOverdue, useStore } from '../store';
import { formatDate, relativeDue } from '../lib/dates';
import { getActivity, timeAgo, type ActivityKind } from '../lib/activity';
import { TrustScoreBadge } from '../components/Dashboard/TrustScoreBadge';
import { Avatar } from '../components/shared/Avatar';
import { Button } from '../components/shared/Modal';
import { CountUp } from '../components/shared/motion';
import { EmptyState } from '../components/shared/EmptyState';
import { useToast } from '../components/shared/Toast';
import { useUi } from '../components/shared/UiProvider';
import { IconAlert, IconBox, IconChart, IconClock, IconGrid, IconHand, IconInbox, IconList, IconPlus, IconReturn, IconSend, IconShield } from '../components/shared/Icons';

function Card({ title, icon, children, action }: { title: string; icon: React.ReactNode; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section data-stagger className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <div className="mb-4 flex items-center gap-2">
        <span className="grid size-8 place-items-center rounded-lg bg-bg text-muted">{icon}</span>
        <h2 className="flex-1 text-base font-semibold text-fg">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Bars({ rows, tone }: { rows: { key: string; label: string; count: number; onClick?: () => void }[]; tone: 'lent' | 'overdue' }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ol className="flex flex-col gap-3">
      {rows.map((r, i) => (
        <li key={r.key}>
          <button type="button" onClick={r.onClick} className="w-full text-left">
            <div className="mb-1 flex items-center justify-between gap-2 text-sm">
              <span className="truncate text-fg">{i + 1}. {r.label}</span>
              <span className="font-semibold tabular-nums text-muted">{r.count}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-bg">
              <div className={`h-full rounded-full transition-[width] duration-700 ${tone === 'lent' ? 'bg-lent' : 'bg-overdue'}`} style={{ width: `${(r.count / max) * 100}%` }} />
            </div>
          </button>
        </li>
      ))}
    </ol>
  );
}

const ACT: Record<ActivityKind, { Icon: typeof IconSend; cls: string; verb: string }> = {
  requested: { Icon: IconSend, cls: 'bg-pending-bg text-pending', verb: 'requested' },
  lent: { Icon: IconHand, cls: 'bg-lent-bg text-lent', verb: 'lent' },
  returned: { Icon: IconReturn, cls: 'bg-available-bg text-available', verb: 'returned' },
  declined: { Icon: IconAlert, cls: 'bg-returned-bg text-returned', verb: 'declined' },
  listed: { Icon: IconPlus, cls: 'bg-surface text-muted', verb: 'listed' },
};

function csvCell(v: string) {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export default function DashboardPage() {
  const { state, userName, itemName } = useStore();
  const toast = useToast();
  const ui = useUi();
  const s = getDashboardStats(state);
  const activity = getActivity(state, 12);
  const dueSoon = state.loans.filter((l) => !l.returnedAt && isDueSoon(l.dueDate, 2)).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const leaderboard = state.users
    .map((u) => ({ u, t: getTrustScore(u.id, state) }))
    .filter((x) => x.t.score !== null)
    .sort((a, b) => (b.t.score ?? 0) - (a.t.score ?? 0) || b.t.onTime - a.t.onTime)
    .slice(0, 6);

  const exportCsv = () => {
    const header = ['Item', 'Owner', 'Borrower', 'Due date', 'Lent at', 'Returned at', 'Status'];
    const rows = state.loans.map((l) => {
      const status = l.returnedAt ? 'returned' : isOverdue(l.dueDate) ? 'overdue' : 'lent';
      return [itemName(l.itemId), userName(l.ownerId), userName(l.borrowerId), l.dueDate, l.lentAt.slice(0, 10), l.returnedAt?.slice(0, 10) ?? '', status];
    });
    const csv = [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'borrowboard-loans.csv';
    a.click();
    URL.revokeObjectURL(url);
    toast.push(`Exported ${rows.length} loans to CSV`, 'ok');
  };

  const kpis = [
    { label: 'Items listed', value: s.totalItems, Icon: IconGrid },
    { label: 'Available now', value: s.availableCount, Icon: IconBox },
    { label: 'Active loans', value: s.activeLoans, Icon: IconHand },
    { label: 'Overdue', value: s.overdueCount, Icon: IconAlert, alert: s.overdueCount > 0 },
    { label: 'Pending requests', value: s.pendingRequests, Icon: IconInbox },
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {kpis.map(({ label, value, Icon, alert }) => (
          <div key={label} data-stagger className={`rounded-2xl border p-4 ${alert ? 'border-overdue bg-overdue-bg' : 'border-border bg-surface'}`}>
            <div className="flex items-center justify-between">
              <span className={`text-sm ${alert ? 'text-overdue' : 'text-muted'}`}>{label}</span>
              <Icon size={18} className={alert ? 'text-overdue' : 'text-muted'} />
            </div>
            <CountUp value={value} className={`mt-2 block text-3xl font-bold tabular-nums ${alert ? 'text-overdue' : 'text-fg'}`} />
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Most borrowed" icon={<IconChart size={16} />}>
          {s.mostBorrowed.length === 0 ? <EmptyState compact title="No loans yet" /> : (
            <Bars tone="lent" rows={s.mostBorrowed.map((m) => ({ key: m.itemId, label: itemName(m.itemId), count: m.count, onClick: () => ui.openItem(m.itemId) }))} />
          )}
        </Card>
        <Card title="Most overdue borrowers" icon={<IconAlert size={16} />}>
          {s.mostOverdue.length === 0 ? <EmptyState compact title="Everyone returns on time" /> : (
            <Bars tone="overdue" rows={s.mostOverdue.map((m) => ({ key: m.userId, label: userName(m.userId), count: m.count }))} />
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card title="Recent activity" icon={<IconList size={16} />}>
          {activity.length === 0 ? <EmptyState compact title="Nothing has happened yet" /> : (
            <ul className="flex flex-col gap-3">
              {activity.map((a) => {
                const m = ACT[a.kind];
                return (
                  <li key={a.id} className="flex items-start gap-3">
                    <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${m.cls}`}><m.Icon size={15} /></span>
                    <p className="min-w-0 flex-1 text-sm text-fg">
                      {userName(a.actorId)} {m.verb}{' '}
                      <button type="button" onClick={() => ui.openItem(a.itemId)} className="font-semibold hover:underline">{itemName(a.itemId)}</button>
                      {a.kind === 'lent' && a.otherId ? ` to ${userName(a.otherId)}` : ''}
                    </p>
                    <span className="shrink-0 text-xs text-muted">{timeAgo(a.at)}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="flex flex-col gap-5">
          <Card title="Due in the next 2 days" icon={<IconClock size={16} />}>
            {dueSoon.length === 0 ? <EmptyState compact title="Nothing due soon" /> : (
              <ul className="flex flex-col gap-2">
                {dueSoon.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 rounded-xl border border-border bg-bg p-2.5">
                    <Avatar id={l.borrowerId} name={userName(l.borrowerId)} size="sm" />
                    <div className="min-w-0 flex-1 text-sm">
                      <p className="truncate font-medium text-fg">{itemName(l.itemId)}</p>
                      <p className="truncate text-xs text-muted">{userName(l.borrowerId)} · {formatDate(l.dueDate)}</p>
                    </div>
                    <span className="rounded-full bg-pending-bg px-2 py-0.5 text-xs font-semibold text-pending">{relativeDue(l.dueDate)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="Trust leaderboard" icon={<IconShield size={16} />}>
            {leaderboard.length === 0 ? <EmptyState compact title="No returns yet" /> : (
              <ol className="flex flex-col gap-2">
                {leaderboard.map(({ u, t }, i) => (
                  <li key={u.id} className="flex items-center gap-3 text-sm">
                    <span className="w-5 text-right font-semibold tabular-nums text-muted">{i + 1}</span>
                    <Avatar id={u.id} name={u.name} size="sm" />
                    <span className="flex-1 truncate text-fg">{u.name}</span>
                    <span className="text-xs text-muted">{t.onTime}/{t.onTime + t.late}</span>
                    <TrustScoreBadge userId={u.id} />
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>

      <Card title="Export" icon={<IconList size={16} />} action={<Button size="sm" onClick={exportCsv}>Download loans CSV</Button>}>
        <p className="text-sm text-muted">Every loan with owner, borrower, due date and status, ready for Excel or Google Sheets.</p>
      </Card>
    </div>
  );
}
