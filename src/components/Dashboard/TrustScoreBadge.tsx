import { getTrustScore, useStore } from '../../store';

/** Borrower trust: on-time returns vs late/overdue loans. */
export function TrustScoreBadge({ userId }: { userId: string }) {
  const { state } = useStore();
  const t = getTrustScore(userId, state);
  if (t.score === null) {
    return <span className="rounded-full bg-returned-bg px-2 py-0.5 text-xs font-semibold text-returned" title="No loan history yet">New borrower</span>;
  }
  const cls = t.score >= 80 ? 'bg-available-bg text-available' : t.score >= 50 ? 'bg-pending-bg text-pending' : 'bg-overdue-bg text-overdue';
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${cls}`} title={`${t.onTime} on time, ${t.late} late or overdue`}>
      Trust {t.score}%
    </span>
  );
}
