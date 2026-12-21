// Shared GSAP motion helpers. Everything runs inside gsap.matchMedia so prefers-reduced-motion skips it.
import { useRef, type ReactNode } from 'react';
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
  const ref = useRef<HTMLSpanElement>(null);
  const last = useRef(0);
  useGSAP(() => {
    const el = ref.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add(OK, () => {
      const obj = { v: last.current };
      gsap.to(obj, { v: value, duration: 0.8, ease: 'power2.out', onUpdate: () => { el.textContent = String(Math.round(obj.v)); } });
    });
    mm.add('(prefers-reduced-motion: reduce)', () => { el.textContent = String(value); });
    last.current = value;
    return () => mm.revert();
  }, { dependencies: [value] });
  return <span ref={ref} className={className}>{value}</span>;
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
