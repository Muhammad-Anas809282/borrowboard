import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import type { ActionResult } from '../../types/borrowboard';

type Kind = 'ok' | 'error' | 'info';
type ToastItem = { id: number; text: string; kind: Kind };
type Ctx = { push: (text: string, kind?: Kind) => void; report: (res: ActionResult, success: string) => boolean };

const ToastCtx = createContext<Ctx | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const seq = useRef(0);

  const dismiss = (id: number) => setToasts((t) => t.filter((x) => x.id !== id));

  const push = useCallback((text: string, kind: Kind = 'ok') => {
    const id = ++seq.current;
    setToasts((t) => [...t.slice(-3), { id, text, kind }]);
    window.setTimeout(() => dismiss(id), 3500);
  }, []);

  const report = useCallback(
    (res: ActionResult, success: string) => {
      if (res.ok) push(success, 'ok');
      else push(res.error ?? 'Something went wrong.', 'error');
      return res.ok;
    },
    [push],
  );

  const style: Record<Kind, string> = {
    ok: 'border-available bg-available-bg text-available',
    error: 'border-overdue bg-overdue-bg text-overdue',
    info: 'border-lent bg-lent-bg text-lent',
  };
  const icon: Record<Kind, string> = { ok: 'M5 10.5l3 3 7-7', error: 'M6 6l8 8M14 6l-8 8', info: 'M10 6v.01M10 9v5' };

  return (
    <ToastCtx.Provider value={{ push, report }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:items-end" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`bb-toast pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${style[t.kind]}`}
          >
            <svg viewBox="0 0 20 20" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d={icon[t.kind]} />
            </svg>
            <span className="flex-1">{t.text}</span>
            <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss" className="opacity-70 hover:opacity-100">×</button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast(): Ctx {
  const c = useContext(ToastCtx);
  if (!c) throw new Error('useToast must be used inside ToastProvider');
  return c;
}
