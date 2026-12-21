import { useCallback, useEffect, useRef, useState } from 'react';
import type { ActionResult } from '../../types/borrowboard';

type Toast = { id: number; text: string; kind: 'ok' | 'error' };

export function useToast() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const push = useCallback((text: string, kind: Toast['kind'] = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, kind }]);
    timers.current.push(window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200));
  }, []);

  /** Show the success text, or the store's error. */
  const report = useCallback(
    (res: ActionResult, success: string) => (res.ok ? push(success) : push(res.error ?? 'Something went wrong.', 'error')),
    [push],
  );

  const view = (
    <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`rounded-lg border px-4 py-2.5 text-sm font-medium shadow-lg ${
            t.kind === 'error' ? 'border-overdue bg-overdue-bg text-overdue' : 'border-border bg-surface text-fg'
          }`}
        >
          {t.text}
        </div>
      ))}
    </div>
  );

  return { push, report, view };
}
