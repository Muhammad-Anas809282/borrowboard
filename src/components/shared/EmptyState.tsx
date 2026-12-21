import type { ReactNode } from 'react';

/** Friendly empty state with a small illustration. */
export function EmptyState({ title, text, action, compact }: { title: string; text?: string; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={`flex flex-col items-center text-center ${compact ? 'gap-1.5 py-5' : 'gap-3 py-10'}`}>
      <svg viewBox="0 0 120 80" className={compact ? 'h-10 w-16' : 'h-20 w-28'} aria-hidden="true">
        <rect x="18" y="22" width="84" height="48" rx="8" className="fill-surface stroke-border" strokeWidth="2" />
        <path d="M18 38h84" className="stroke-border" strokeWidth="2" />
        <rect x="30" y="48" width="36" height="6" rx="3" className="fill-border" />
        <rect x="30" y="58" width="22" height="5" rx="2.5" className="fill-border" />
        <circle cx="86" cy="18" r="10" className="fill-lent-bg stroke-lent" strokeWidth="2" />
        <path d="M82 18l3 3 5-6" className="stroke-lent" strokeWidth="2" fill="none" strokeLinecap="round" />
      </svg>
      <p className="text-sm font-semibold text-fg">{title}</p>
      {text && <p className="max-w-xs text-sm text-muted">{text}</p>}
      {action}
    </div>
  );
}
