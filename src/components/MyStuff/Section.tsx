import type { ReactNode } from 'react';
import { EmptyState } from '../shared/EmptyState';

export function Section({
  title, count, empty, emptyText, children, tone = 'default', id, icon,
}: {
  title: string;
  count: number;
  empty: string;
  emptyText?: string;
  children: ReactNode;
  tone?: 'default' | 'overdue';
  id?: string;
  icon?: ReactNode;
}) {
  const alert = tone === 'overdue' && count > 0;
  return (
    <section id={id} data-stagger className={`rounded-2xl border p-4 sm:p-5 ${alert ? 'border-overdue bg-overdue-bg' : 'border-border bg-surface'}`}>
      <div className="mb-3 flex items-center gap-2">
        {icon && <span className={`grid size-8 place-items-center rounded-lg ${alert ? 'bg-bg text-overdue' : 'bg-bg text-muted'}`}>{icon}</span>}
        <h2 className={`flex-1 text-base font-semibold ${alert ? 'text-overdue' : 'text-fg'}`}>{title}</h2>
        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold tabular-nums ${alert ? 'border-overdue bg-bg text-overdue' : 'border-border bg-bg text-muted'}`}>{count}</span>
      </div>
      {count === 0 ? <EmptyState compact title={empty} text={emptyText} /> : <ul className="flex flex-col gap-2">{children}</ul>}
    </section>
  );
}

export function Row({ children, tone }: { children: ReactNode; tone?: 'overdue' }) {
  return (
    <li className={`flex flex-col gap-3 rounded-xl border bg-bg p-3 transition-colors sm:flex-row sm:items-center sm:justify-between ${tone === 'overdue' ? 'border-overdue' : 'border-border hover:border-primary'}`}>
      {children}
    </li>
  );
}
