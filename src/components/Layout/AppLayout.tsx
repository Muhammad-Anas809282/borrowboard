// ⚠ STAND-IN APP SHELL (upgraded for the live demo). Okasha's store is the data source; this shell is UI only.
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ROUTES, userPath } from '../../routes';
import { addUser, isOverdue, resetDemoData, switchUser, useStore, useStoreReady } from '../../store';
import { Avatar } from '../shared/Avatar';
import { Button, ConfirmDialog, Field, Modal, inputCls } from '../shared/Modal';
import { useToast } from '../shared/Toast';
import { useUi } from '../shared/UiProvider';
import { CommandPalette, HeaderSearch } from '../shared/CommandPalette';
import { NotificationBell } from '../shared/NotificationBell';
import { PageTransition } from '../shared/motion';
import { IconChart, IconCheck, IconChevron, IconGrid, IconLogo, IconMoon, IconPlus, IconRefresh, IconSearch, IconSun, IconUser, IconUserPlus, IconBox } from '../shared/Icons';

const THEME_KEY = 'borrowboard_theme_v1';
type Mode = 'light' | 'dark';

function readMode(): Mode {
  try {
    const m = localStorage.getItem(THEME_KEY);
    if (m === 'light' || m === 'dark') return m;
  } catch { /* ignore */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function titleFor(path: string): { title: string; sub: string } {
  if (path === ROUTES.browse) return { title: 'Browse', sub: 'Everything you can borrow on campus' };
  if (path === ROUTES.myStuff) return { title: 'My Stuff', sub: 'What you lent, borrowed and asked for' };
  if (path === ROUTES.dashboard) return { title: 'Dashboard', sub: 'Campus lending at a glance' };
  if (path.startsWith('/items/')) return { title: 'Item', sub: 'Details, status and loan history' };
  if (path.startsWith('/users/')) return { title: 'Profile', sub: 'Trust, items and borrowing history' };
  return { title: 'BorrowBoard', sub: '' };
}

function UserMenu({ onAdd, placement }: { onAdd: () => void; placement: 'up' | 'down' }) {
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

  const trigger = placement === 'up' ? (
    <button
      type="button"
      aria-haspopup="listbox"
      aria-expanded={open}
      aria-label={`Acting as ${currentUser.name}. Switch user`}
      onClick={() => setOpen((o) => !o)}
      className="flex w-full items-center gap-3 rounded-xl border border-border bg-bg p-2 text-left transition-colors hover:border-primary"
    >
      <Avatar id={currentUser.id} name={currentUser.name} />
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block text-xs text-muted">Acting as</span>
        <span className="block truncate text-sm font-semibold text-fg">{currentUser.name}</span>
      </span>
      <IconChevron size={16} className={`text-muted transition-transform ${open ? '' : 'rotate-180'}`} />
    </button>
  ) : (
    <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open} aria-label={`Acting as ${currentUser.name}. Switch user`} className="rounded-xl ring-2 ring-transparent transition hover:ring-border">
      <Avatar id={currentUser.id} name={currentUser.name} />
    </button>
  );

  return (
    <div ref={ref} className="relative">
      {trigger}
      {open && (
        <div className={`bb-pop absolute z-50 w-72 overflow-hidden rounded-2xl border border-border bg-bg shadow-xl ${placement === 'up' ? 'bottom-full left-0 mb-2' : 'right-0 top-full mt-2'}`}>
          <p className="border-b border-border px-4 py-2.5 text-xs font-medium text-muted">Switch user to act as someone else</p>
          <ul role="listbox" aria-label="Users" className="max-h-80 overflow-y-auto p-1">
            {state.users.map((u) => (
              <li key={u.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={u.id === currentUser.id}
                  onClick={() => { switchUser(u.id); setOpen(false); toast.push(`Now acting as ${u.name}`, 'info'); }}
                  className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-1.5 text-left hover:bg-surface"
                >
                  <Avatar id={u.id} name={u.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-fg">{u.name}</span>
                    {u.campusTag && <span className="block text-xs text-muted">{u.campusTag}</span>}
                  </span>
                  {u.id === currentUser.id && <IconCheck size={16} className="text-primary" />}
                </button>
              </li>
            ))}
          </ul>
          <div className="grid grid-cols-2 border-t border-border">
            <Link to={userPath(currentUser.id)} onClick={() => setOpen(false)} className="flex min-h-11 items-center justify-center gap-2 text-sm font-semibold text-fg hover:bg-surface"><IconUser size={16} />My profile</Link>
            <button type="button" onClick={() => { setOpen(false); onAdd(); }} className="flex min-h-11 items-center justify-center gap-2 border-l border-border text-sm font-semibold text-primary hover:bg-surface"><IconUserPlus size={16} />Add user</button>
          </div>
        </div>
      )}
    </div>
  );
}

function Skeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Loading campus data">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="animate-pulse rounded-2xl bg-surface p-3">
          <div className="h-36 rounded-xl bg-border" />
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
  const [mobileSearch, setMobileSearch] = useState(false);
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');

  useEffect(() => {
    document.documentElement.dataset.mode = mode;
    try { localStorage.setItem(THEME_KEY, mode); } catch { /* ignore */ }
  }, [mode]);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [pathname]);

  const me = currentUser?.id ?? '';
  const myItemIds = new Set(state.items.filter((i) => i.ownerId === me).map((i) => i.id));
  const incoming = state.requests.filter((r) => r.status === 'pending' && myItemIds.has(r.itemId)).length;
  const overdue = state.loans.filter((l) => !l.returnedAt && (l.ownerId === me || l.borrowerId === me) && isOverdue(l.dueDate)).length;
  const page = titleFor(pathname);
  const profilePath = me ? userPath(me) : ROUTES.browse;

  const submitUser = (e?: FormEvent) => {
    e?.preventDefault();
    if (toast.report(addUser(name, tag), `Welcome, ${name.trim()}. You are now acting as them.`)) {
      setName(''); setTag(''); setAddOpen(false);
    }
  };

  const navItems = [
    { to: ROUTES.browse, label: 'Browse', Icon: IconGrid, end: true, badge: 0 },
    { to: ROUTES.myStuff, label: 'My Stuff', Icon: IconBox, end: false, badge: incoming + overdue },
    { to: ROUTES.dashboard, label: 'Dashboard', Icon: IconChart, end: false, badge: 0 },
    { to: profilePath, label: 'Profile', Icon: IconUser, end: false, badge: 0 },
  ];

  const themeBtn = (
    <button
      type="button"
      onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}
      className="grid size-11 place-items-center rounded-xl border border-border bg-surface text-fg transition-colors hover:border-primary"
      aria-label={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      title={mode === 'dark' ? 'Light mode' : 'Dark mode'}
    >
      {mode === 'dark' ? <IconSun size={18} /> : <IconMoon size={18} />}
    </button>
  );

  return (
    <div className="min-h-dvh bg-bg text-fg lg:grid lg:grid-cols-[248px_1fr]">
      <a href="#main" className="sr-only z-[70] rounded-lg bg-primary px-4 py-2 text-on-primary focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>

      {/* Sidebar (desktop) */}
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 border-r border-border bg-surface px-4 py-5 lg:flex">
        <Link to={ROUTES.browse} className="flex items-center gap-2.5 px-1" aria-label="BorrowBoard home">
          <span className="grid size-10 place-items-center rounded-xl bg-primary text-on-primary"><IconLogo size={22} /></span>
          <span className="leading-tight">
            <span className="block text-[17px] font-semibold tracking-tight text-fg">BorrowBoard</span>
            <span className="block text-xs text-muted">Bring things back</span>
          </span>
        </Link>

        <Button className="w-full" onClick={ui.openAddItem}><IconPlus size={16} />List an item</Button>

        <nav className="flex flex-col gap-0.5" aria-label="Main">
          {navItems.map(({ to, label, Icon, end, badge }) => (
            <NavLink
              key={label}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${isActive ? 'bg-bg text-primary shadow-sm ring-1 ring-border' : 'text-muted hover:bg-bg hover:text-fg'}`
              }
            >
              <Icon size={18} />
              <span className="flex-1">{label}</span>
              {badge > 0 && <span className={`grid min-w-6 place-items-center rounded-md px-1.5 text-xs font-semibold tabular-nums ${overdue ? 'bg-overdue-bg text-overdue' : 'bg-pending-bg text-pending'}`}>{badge}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-3">
          <UserMenu onAdd={() => setAddOpen(true)} placement="up" />
          <div className="flex items-center justify-between">
            {themeBtn}
            <button type="button" onClick={() => setResetOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 px-2 text-xs text-muted hover:text-fg"><IconRefresh size={14} />Reset demo data</button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col pb-24 lg:pb-0">
        {/* Desktop / tablet header: search bar on top */}
        <header className="sticky top-0 z-30 hidden border-b border-border bg-bg/85 backdrop-blur-md md:block">
          <div className="mx-auto flex max-w-6xl items-center gap-4 px-6 py-3">
            <Link to={ROUTES.browse} className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-on-primary lg:hidden" aria-label="BorrowBoard home"><IconLogo size={20} /></Link>
            <div className="flex flex-1 justify-center"><HeaderSearch /></div>
            <NotificationBell />
            <div className="lg:hidden">{themeBtn}</div>
            <div className="lg:hidden"><UserMenu onAdd={() => setAddOpen(true)} placement="down" /></div>
          </div>
        </header>

        {/* Mobile header: compact */}
        <header className="sticky top-0 z-30 border-b border-border bg-bg/90 backdrop-blur-md md:hidden">
          <div className="flex items-center gap-2 px-4 py-2">
            <Link to={ROUTES.browse} className="grid size-9 place-items-center rounded-xl bg-primary text-on-primary" aria-label="BorrowBoard home"><IconLogo size={18} /></Link>
            <p className="min-w-0 flex-1 truncate text-base font-semibold tracking-tight text-fg">{page.title}</p>
            <button type="button" onClick={() => setMobileSearch(true)} aria-label="Search" className="grid size-11 place-items-center rounded-xl text-fg hover:bg-surface"><IconSearch size={20} /></button>
            <NotificationBell />
            <UserMenu onAdd={() => setAddOpen(true)} placement="down" />
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-10 pt-6 sm:px-6 md:pt-8">
          <div className="mb-6 hidden md:block">
            <h1 className="text-balance text-3xl font-semibold tracking-tight text-fg">{page.title}</h1>
            {page.sub && <p className="mt-1 text-sm text-muted">{page.sub}</p>}
          </div>
          {ready ? <PageTransition key={pathname}><Outlet /></PageTransition> : <Skeleton />}
        </main>
      </div>

      {/* Bottom tab bar (mobile + tablet) with center FAB */}
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 items-end border-t border-border bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden" aria-label="Main mobile">
        {navItems.slice(0, 2).map(({ to, label, Icon, end, badge }) => (
          <NavLink key={label} to={to} end={end} className={({ isActive }) => `relative flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${isActive ? 'text-primary' : 'text-muted'}`}>
            <Icon size={22} />{label}
            {badge > 0 && <span className="absolute right-[22%] top-2 grid min-w-5 place-items-center rounded-md bg-overdue-bg px-1 text-[10px] font-semibold text-overdue">{badge}</span>}
          </NavLink>
        ))}
        <div className="flex justify-center">
          <button type="button" onClick={ui.openAddItem} aria-label="List an item" className="-mt-6 mb-2 grid size-14 place-items-center rounded-2xl bg-primary text-on-primary shadow-lg transition-transform active:scale-95">
            <IconPlus size={26} />
          </button>
        </div>
        {navItems.slice(2).map(({ to, label, Icon, end }) => (
          <NavLink key={label} to={to} end={end} className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${isActive ? 'text-primary' : 'text-muted'}`}>
            <Icon size={22} />{label}
          </NavLink>
        ))}
      </nav>

      <CommandPalette open={mobileSearch} onClose={() => setMobileSearch(false)} />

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
