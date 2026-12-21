// Themed listbox that replaces native <select>. Keyboard: arrows, Home/End, Enter, Esc, type-ahead.
// Desktop: popover. Mobile (< md): bottom sheet.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { IconCheck, IconChevron } from './Icons';

export type Option = { value: string; label: string; hint?: string; icon?: ReactNode };

function useIsMobile() {
  const q = '(max-width: 767px)';
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(q).matches);
  useEffect(() => {
    const mq = window.matchMedia(q);
    const on = () => setM(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return m;
}

export function Dropdown({
  value, options, onChange, ariaLabel, className = '', placeholder = 'Select…', name,
}: {
  value: string;
  options: Option[];
  onChange: (v: string) => void;
  ariaLabel: string;
  className?: string;
  placeholder?: string;
  name?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ s: '', t: 0 });
  const id = useId();
  const mobile = useIsMobile();
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    const close = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', close);
    setTimeout(() => list.current?.focus(), 0);
    return () => document.removeEventListener('mousedown', close);
  }, [open, options, value]);

  useEffect(() => {
    list.current?.querySelector(`[data-idx="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const pick = (i: number) => {
    const o = options[i];
    if (o) onChange(o.value);
    setOpen(false);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(a + 1, options.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(options.length - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(active); }
    else if (e.key === 'Escape' || e.key === 'Tab') { setOpen(false); }
    else if (e.key.length === 1) {
      const now = Date.now();
      typed.current = { s: (now - typed.current.t < 600 ? typed.current.s : '') + e.key.toLowerCase(), t: now };
      const i = options.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.s));
      if (i >= 0) setActive(i);
    }
  };

  const items = (
    <ul
      ref={list}
      id={`${id}-list`}
      role="listbox"
      tabIndex={-1}
      aria-label={ariaLabel}
      aria-activedescendant={`${id}-opt-${active}`}
      onKeyDown={onKey}
      className="max-h-72 overflow-y-auto p-1 outline-none"
    >
      {options.map((o, i) => (
        <li
          key={o.value}
          id={`${id}-opt-${i}`}
          data-idx={i}
          role="option"
          aria-selected={o.value === value}
          onMouseEnter={() => setActive(i)}
          onClick={() => pick(i)}
          className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm md:min-h-9 ${i === active ? 'bg-surface text-fg' : 'text-fg'}`}
        >
          {o.icon && <span className="text-muted">{o.icon}</span>}
          <span className="min-w-0 flex-1">
            <span className={`block truncate ${o.value === value ? 'font-semibold' : ''}`}>{o.label}</span>
            {o.hint && <span className="block truncate text-xs text-muted">{o.hint}</span>}
          </span>
          {o.value === value && <IconCheck size={16} className="text-primary" />}
        </li>
      ))}
    </ul>
  );

  return (
    <div ref={wrap} className={`relative ${className}`}>
      <button
        type="button"
        name={name}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={`${ariaLabel}: ${selected?.label ?? placeholder}`}
        data-dropdown={ariaLabel}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); setOpen(true); } }}
        className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-border bg-bg px-3 text-left text-sm text-fg transition-colors hover:border-primary focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary"
      >
        {selected?.icon && <span className="text-muted">{selected.icon}</span>}
        <span className={`min-w-0 flex-1 truncate ${selected ? 'text-fg' : 'text-muted'}`}>{selected?.label ?? placeholder}</span>
        <IconChevron size={16} className={`shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && !mobile && (
        <div className="bb-pop absolute left-0 right-0 z-50 mt-1.5 min-w-48 overflow-hidden rounded-xl border border-border bg-bg shadow-xl">{items}</div>
      )}
      {open && mobile && (
        <div className="fixed inset-0 z-[60]">
          <div className="absolute inset-0 bg-fg/40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="bb-pop absolute inset-x-0 bottom-0 rounded-t-2xl border-t border-border bg-bg pb-[env(safe-area-inset-bottom)] shadow-2xl">
            <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-border" />
            <p className="px-4 pb-1 pt-3 text-sm font-semibold text-fg">{ariaLabel}</p>
            {items}
          </div>
        </div>
      )}
    </div>
  );
}
