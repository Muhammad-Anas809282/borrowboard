import { getDashboardStats, useStore } from '../store';
import { TrustScoreBadge } from '../components/Dashboard/TrustScoreBadge';

function Stat({ label, value, tone }: { label: string; value: number; tone?: 'overdue' }) {
  const alert = tone === 'overdue' && value > 0;
  return (
    <div className={`rounded-xl border p-4 ${alert ? 'border-overdue bg-overdue-bg' : 'border-border bg-surface'}`}>
      <p className={`text-sm ${alert ? 'text-overdue' : 'text-muted'}`}>{label}</p>
      <p className={`mt-1 text-3xl font-bold tabular-nums ${alert ? 'text-overdue' : 'text-fg'}`}>{value}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { state, userName, itemName } = useStore();
  const s = getDashboardStats(state);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 py-6">
      <header>
        <h1 className="text-2xl font-bold text-fg">Dashboard</h1>
        <p className="text-sm text-muted">What is out across campus right now.</p>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Items listed" value={s.totalItems} />
        <Stat label="Available now" value={s.availableCount} />
        <Stat label="Active loans" value={s.activeLoans} />
        <Stat label="Overdue" value={s.overdueCount} tone="overdue" />
        <Stat label="Pending requests" value={s.pendingRequests} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-surface p-4 sm:p-5">
          <h2 className="mb-3 text-base font-semibold text-fg">Most borrowed</h2>
          {s.mostBorrowed.length === 0 ? (
            <p className="text-sm text-muted">No loans yet.</p>
          ) : (
            <ol className="flex flex-col gap-2">
              {s.mostBorrowed.map((m, i) => (
                <li key={m.itemId} className="flex items-center justify-between rounded-lg border border-border bg-bg px-3 py-2 text-sm">
                  <span className="text-fg">{i + 1}. {itemName(m.itemId)}</span>
                  <span className="font-semibold tabular-nums text-muted">{m.count}×</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="rounded-xl border border-border bg-surface p-4 sm:p-5">
          <h2 className="mb-3 text-base font-semibold text-fg">Most overdue borrowers</h2>
          {s.mostOverdue.length === 0 ? (
            <p className="text-sm text-muted">Everyone returns on time.</p>
          ) : (
            <ol className="flex flex-col gap-2">
              {s.mostOverdue.map((m, i) => (
                <li key={m.userId} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-sm">
                  <span className="text-fg">{i + 1}. {userName(m.userId)}</span>
                  <span className="flex items-center gap-2">
                    <TrustScoreBadge userId={m.userId} />
                    <span className="font-semibold tabular-nums text-muted">{m.count} late</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className="rounded-xl border border-border bg-surface p-4 sm:p-5">
        <h2 className="mb-3 text-base font-semibold text-fg">Borrower trust</h2>
        <ul className="flex flex-wrap gap-3">
          {state.users.map((u) => (
            <li key={u.id} className="flex items-center gap-2 rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg">
              {u.name}
              <TrustScoreBadge userId={u.id} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
