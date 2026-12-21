import type { ReactNode } from 'react';

export function Section({
  title, count, empty, children, tone = 'default', id,
}: {
  title: string;
  count: number;
  empty: string;
  children: ReactNode;
  tone?: 'default' | 'overdue';
  id?: string;
}) {
  return (
    <section
      id={id}
      className={`rounded-xl border p-4 sm:p-5 ${tone === 'overdue' && count > 0 ? 'border-overdue bg-overdue-bg' : 'border-border bg-surface'}`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className={`text-base font-semibold ${tone === 'overdue' && count > 0 ? 'text-overdue' : 'text-fg'}`}>{title}</h2>
        <span className="rounded-full border border-border bg-bg px-2 py-0.5 text-xs font-semibold text-muted">{count}</span>
      </div>
      {count === 0 ? <p className="py-3 text-sm text-muted">{empty}</p> : <ul className="flex flex-col gap-2">{children}</ul>}
    </section>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border bg-bg p-3 sm:flex-row sm:items-center sm:justify-between">
      {children}
    </li>
  );
}

export function Btn({
  children, onClick, variant = 'primary', type = 'button', disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'ghost';
  type?: 'button' | 'submit';
  disabled?: boolean;
}) {
  const cls =
    variant === 'primary'
      ? 'bg-primary text-on-primary hover:opacity-90'
      : 'border border-border bg-surface text-fg hover:bg-bg';
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`min-h-9 rounded-lg px-3 py-1.5 text-sm font-semibold transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 ${cls}`}
    >
      {children}
    </button>
  );
}
