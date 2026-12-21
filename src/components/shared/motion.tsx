// Shared GSAP motion helpers. Everything runs inside gsap.matchMedia so prefers-reduced-motion skips it.
import { useEffect, useRef, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(useGSAP);

const OK = '(prefers-reduced-motion: no-preference)';

/** Fades/slides the page in on mount (use with key={pathname} for route transitions). */
export function PageTransition({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(OK, () => {
      gsap.from(ref.current, { autoAlpha: 0, y: 14, duration: 0.35, ease: 'power2.out', clearProps: 'all' });
      const cards = ref.current?.querySelectorAll('[data-stagger]');
      if (cards?.length) gsap.from(cards, { autoAlpha: 0, y: 18, duration: 0.4, stagger: 0.035, ease: 'power2.out', delay: 0.05, clearProps: 'all' });
    });
    return () => mm.revert();
  }, { scope: ref });
  return <div ref={ref}>{children}</div>;
}

/** Number that counts up when it first appears or changes. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  // React never renders text into this span; GSAP owns it, and every exit path writes the exact value,
  // so an interrupted or reverted tween can never leave a stale number on screen.
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const write = (n: number) => { shown.current = n; el.textContent = String(n); };
    const from = shown.current;
    if (from === value || document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { write(value); return; }
    // rAF pauses in background tabs; this guarantees the exact final number either way.
    const done = window.setTimeout(() => { cancelAnimationFrame(raf); write(value); }, 760);
    const start = performance.now();
    const dur = 700;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      write(Math.round(from + (value - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(done); write(value); };
  }, [value]);
  return <span ref={ref} className={className} aria-label={String(value)} data-value={value} />;
}

/** Slide-in side drawer from the right. */
export function useDrawerMotion(open: boolean) {
  const panel = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (!open) return;
    const mm = gsap.matchMedia();
    mm.add(OK, () => {
      gsap.from(backdrop.current, { autoAlpha: 0, duration: 0.2 });
      gsap.from(panel.current, { xPercent: 100, duration: 0.35, ease: 'power3.out' });
    });
    return () => mm.revert();
  }, { dependencies: [open] });
  return { panel, backdrop };
}
