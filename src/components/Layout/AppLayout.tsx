// ⚠ STAND-IN APP SHELL (upgraded for the live demo) — Okasha owns src/components/Layout/*.
// Okasha's version wins on merge unless Anas decides otherwise. Uses only the §5.4 store contract.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { ROUTES } from '../../routes';
import { addUser, isOverdue, resetDemoData, switchUser, useStore, useStoreReady } from '../../store';
import { Avatar } from '../shared/Avatar';
import { Button, ConfirmDialog, Field, Modal, inputCls } from '../shared/Modal';
import { useToast } from '../shared/Toast';
import { useUi } from '../shared/UiProvider';
import { CommandPalette } from '../shared/CommandPalette';
import { NotificationBell } from '../shared/NotificationBell';
import { PageTransition } from '../shared/motion';
import { IconChart, IconCheck, IconChevron, IconGrid, IconLogo, IconMoon, IconPlus, IconRefresh, IconSearch, IconSun, IconUser, IconUserPlus } from '../shared/Icons';

const THEME_KEY = 'borrowboard_theme_v1';
type Mode = 'light' | 'dark';

function readMode(): Mode {
  try {
    const m = localStorage.getItem(THEME_KEY);
    if (m === 'light' || m === 'dark') return m;
  } catch { /* ignore */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

const TITLES: Record<string, { title: string; sub: string }> = {
  [ROUTES.browse]: { title: 'Browse', sub: 'Everything you can borrow on campus' },
  [ROUTES.myStuff]: { title: 'My Stuff', sub: 'What you lent, borrowed and asked for' },
  [ROUTES.dashboard]: { title: 'Dashboard', sub: 'Campus lending at a glance' },
};

function UserSwitcher({ onAdd, up }: { onAdd: () => void; up?: boolean }) {
  const { state, currentUser } = useStore();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', esc); };
  }, [open]);

  if (!currentUser) return <Button onClick={onAdd}><IconUserPlus size={16} />Add user</Button>;

  return (
    <div ref={ref} className="relative w-full">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Acting as ${currentUser.name}. Switch user`}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 rounded-xl border border-border bg-bg p-2 text-left hover:border-primary focus-visible:outline-2 focus-visible:outline-primary"
      >
        <Avatar id={currentUser.id} name={currentUser.name} />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block text-xs text-muted">Acting as</span>
          <span className="block truncate text-sm font-semibold text-fg">{currentUser.name}</span>
        </span>
        <IconChevron size={16} className={`text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className={`bb-pop absolute z-50 w-64 overflow-hidden rounded-xl border border-border bg-bg shadow-xl ${up ? 'bottom-full left-0 mb-2' : 'right-0 top-full mt-2'}`}>
          <p className="border-b border-border px-3 py-2 text-xs font-semibold uppercase tracking-wide text-muted">Switch user</p>
          <ul role="listbox" className="max-h-72 overflow-y-auto py-1">
            {state.users.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={u.id === currentUser.id}
                  onClick={() => { switchUser(u.id); setOpen(false); toast.push(`Now acting as ${u.name}`, 'info'); }}
                  className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-surface"
                >
                  <Avatar id={u.id} name={u.name} size="sm" />
                  <span className="flex-1">
                    <span className="block text-sm font-medium text-fg">{u.name}</span>
                    {u.campusTag && <span className="block text-xs text-muted">{u.campusTag}</span>}
                  </span>
                  {u.id === currentUser.id && <IconCheck size={16} className="text-primary" />}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => { setOpen(false); onAdd(); }} className="flex w-full items-center gap-2 border-t border-border px-3 py-2.5 text-sm font-semibold text-primary hover:bg-surface">
            <IconUserPlus size={16} /> Add a new user
          </button>
        </div>
      )}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading campus data">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-2xl border border-border bg-surface p-4">
          <div className="h-32 rounded-lg bg-border" />
          <div className="mt-4 h-4 w-2/3 rounded bg-border" />
          <div className="mt-2 h-3 w-1/3 rounded bg-border" />
        </div>
      ))}
    </div>
  );
}

export function AppLayout() {
  const { state, currentUser } = useStore();
  const ready = useStoreReady();
  const toast = useToast();
  const ui = useUi();
  const { pathname } = useLocation();
  const [mode, setMode] = useState<Mode>(readMode);
  const [addOpen, setAddOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');

  useEffect(() => {
    document.documentElement.dataset.mode = mode;
    try { localStorage.setItem(THEME_KEY, mode); } catch { /* ignore */ }
  }, [mode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPaletteOpen((o) => !o); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const me = currentUser?.id ?? '';
  const myItemIds = new Set(state.items.filter((i) => i.ownerId === me).map((i) => i.id));
  const incoming = state.requests.filter((r) => r.status === 'pending' && myItemIds.has(r.itemId)).length;
  const overdue = state.loans.filter((l) => !l.returnedAt && (l.ownerId === me || l.borrowerId === me) && isOverdue(l.dueDate)).length;
  const page = TITLES[pathname] ?? TITLES[ROUTES.browse];

  const submitUser = (e?: FormEvent) => {
    e?.preventDefault();
    if (toast.report(addUser(name, tag), `Welcome, ${name.trim()}! You're now acting as them.`)) {
      setName(''); setTag(''); setAddOpen(false);
    }
  };

  const navItems = [
    { to: ROUTES.browse, label: 'Browse', Icon: IconGrid, end: true, badge: 0 },
    { to: ROUTES.myStuff, label: 'My Stuff', Icon: IconUser, end: false, badge: incoming + overdue },
    { to: ROUTES.dashboard, label: 'Dashboard', Icon: IconChart, end: false, badge: 0 },
  ];

  const themeBtn = (
    <button
      type="button"
      onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}
      className="grid size-10 place-items-center rounded-lg border border-border bg-surface text-fg hover:border-primary focus-visible:outline-2 focus-visible:outline-primary"
      aria-label={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {mode === 'dark' ? <IconSun size={18} /> : <IconMoon size={18} />}
    </button>
  );

  return (
    <div className="min-h-screen bg-bg text-fg lg:grid lg:grid-cols-[256px_1fr]">
      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-border bg-surface p-4 lg:flex">
        <NavLink to={ROUTES.browse} className="flex items-center gap-2.5 px-2 py-1" aria-label="BorrowBoard home">
          <span className="grid size-10 place-items-center rounded-xl bg-primary text-on-primary"><IconLogo size={22} /></span>
          <span className="leading-tight">
            <span className="block text-lg font-bold tracking-tight text-fg">BorrowBoard</span>
            <span className="block text-xs text-muted">Bring things back</span>
          </span>
        </NavLink>

        <Button className="mt-6 w-full" onClick={ui.openAddItem}><IconPlus size={16} />List an item</Button>

        <nav className="mt-6 flex flex-col gap-1" aria-label="Main">
          {navItems.map(({ to, label, Icon, end, badge }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors ${isActive ? 'bg-bg text-primary shadow-sm ring-1 ring-border' : 'text-muted hover:bg-bg hover:text-fg'}`
              }
            >
              <Icon size={18} />
              <span className="flex-1">{label}</span>
              {badge > 0 && <span className={`grid min-w-6 place-items-center rounded-full px-1.5 text-xs font-bold ${overdue ? 'bg-overdue-bg text-overdue' : 'bg-pending-bg text-pending'}`}>{badge}</span>}
            </NavLink>
          ))}
        </nav>

        <button type="button" onClick={() => setPaletteOpen(true)} className="mt-6 flex items-center gap-2 rounded-xl border border-border bg-bg px-3 py-2 text-sm text-muted hover:border-primary">
          <IconSearch size={16} /><span className="flex-1 text-left">Quick search</span><kbd className="rounded border border-border px-1.5 text-xs">Ctrl K</kbd>
        </button>

        <div className="mt-auto flex flex-col gap-3">
          <UserSwitcher onAdd={() => setAddOpen(true)} up />
          <div className="flex items-center justify-between">
            {themeBtn}
            <button type="button" onClick={() => setResetOpen(true)} className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-fg"><IconRefresh size={14} />Reset demo data</button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col pb-20 lg:pb-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
            <span className="grid size-9 place-items-center rounded-xl bg-primary text-on-primary lg:hidden"><IconLogo size={20} /></span>
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-lg font-bold text-fg sm:text-xl">{page.title}</h1>
              <p className="hidden truncate text-xs text-muted sm:block">{page.sub}</p>
            </div>
            <button type="button" onClick={() => setPaletteOpen(true)} aria-label="Search (Ctrl K)" className="hidden min-h-10 w-64 items-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm text-muted hover:border-primary md:flex lg:hidden xl:flex">
              <IconSearch size={16} /><span className="flex-1 text-left">Search items, people…</span><kbd className="text-xs">Ctrl K</kbd>
            </button>
            <button type="button" onClick={() => setPaletteOpen(true)} aria-label="Search" className="grid size-10 place-items-center rounded-lg border border-border bg-surface text-fg md:hidden"><IconSearch size={18} /></button>
            <NotificationBell />
            <div className="lg:hidden">{themeBtn}</div>
            <div className="w-auto lg:hidden"><MobileUser onAdd={() => setAddOpen(true)} /></div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6">
          {ready ? <PageTransition key={pathname}><Outlet /></PageTransition> : <Skeleton />}
        </main>
      </div>

      {/* Bottom tab bar (mobile) */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-bg/95 backdrop-blur lg:hidden" aria-label="Main mobile">
        {navItems.map(({ to, label, Icon, end, badge }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `relative flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold ${isActive ? 'text-primary' : 'text-muted'}`}>
            <Icon size={20} />{label}
            {badge > 0 && <span className="absolute right-1/4 top-1.5 grid min-w-4 place-items-center rounded-full bg-overdue-bg px-1 text-[10px] font-bold text-overdue">{badge}</span>}
          </NavLink>
        ))}
        <button type="button" onClick={ui.openAddItem} className="flex flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold text-primary"><IconPlus size={20} />List item</button>
      </nav>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add a user"
        size="sm"
        footer={<><Button variant="ghost" onClick={() => setAddOpen(false)}>Cancel</Button><Button onClick={() => submitUser()} disabled={!name.trim()}><IconUserPlus size={16} />Add and switch</Button></>}
      >
        <form onSubmit={submitUser} className="flex flex-col gap-4">
          <Field label="Name"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. User C" required /></Field>
          <Field label="Campus tag (optional)" hint="Batch or department, e.g. CS-26"><input className={inputCls} value={tag} onChange={(e) => setTag(e.target.value)} placeholder="CS-26" /></Field>
          <button type="submit" className="hidden" tabIndex={-1} aria-hidden="true" />
        </form>
      </Modal>

      <ConfirmDialog
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Reset demo data?"
        message="This replaces every user, item, request and loan in this browser with the campus sample data. It cannot be undone."
        confirmLabel="Reset data"
        danger
        onConfirm={() => { resetDemoData().then((r) => toast.report(r, 'Campus demo data restored')); }}
      />
    </div>
  );
}

function MobileUser({ onAdd }: { onAdd: () => void }) {
  const { currentUser } = useStore();
  const [open, setOpen] = useState(false);
  if (!currentUser) return null;
  return (
    <div className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-label={`Acting as ${currentUser.name}. Switch user`} className="rounded-full ring-2 ring-border">
        <Avatar id={currentUser.id} name={currentUser.name} size="md" />
      </button>
      {open && <div className="absolute right-0 top-full z-50 mt-2 w-64"><UserSwitcherInline onDone={() => setOpen(false)} onAdd={onAdd} /></div>}
    </div>
  );
}

function UserSwitcherInline({ onDone, onAdd }: { onDone: () => void; onAdd: () => void }) {
  const { state, currentUser } = useStore();
  const toast = useToast();
  return (
    <div className="bb-pop overflow-hidden rounded-xl border border-border bg-bg shadow-xl">
      <ul className="max-h-72 overflow-y-auto py-1">
        {state.users.map((u) => (
          <li key={u.id}>
            <button type="button" onClick={() => { switchUser(u.id); onDone(); toast.push(`Now acting as ${u.name}`, 'info'); }} className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-surface">
              <Avatar id={u.id} name={u.name} size="sm" />
              <span className="flex-1 text-sm text-fg">{u.name}</span>
              {u.id === currentUser?.id && <IconCheck size={16} className="text-primary" />}
            </button>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => { onDone(); onAdd(); }} className="flex w-full items-center gap-2 border-t border-border px-3 py-2.5 text-sm font-semibold text-primary hover:bg-surface"><IconUserPlus size={16} />Add a new user</button>
    </div>
  );
}
