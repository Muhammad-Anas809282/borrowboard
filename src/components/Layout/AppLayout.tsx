// ⚠ STAND-IN LAYOUT — Okasha owns src/components/Layout/*. Minimal nav + Switch/Add User +
// theme toggle so Part B can be gate-tested. Replace with Okasha's on merge.
import { useEffect, useState, type FormEvent } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { ROUTES } from '../../routes';
import { addUser, resetDemoData, switchUser, useStore } from '../../store';

const THEME_KEY = 'borrowboard_theme_v1';
type Mode = 'light' | 'dark';

function readMode(): Mode {
  try {
    const m = localStorage.getItem(THEME_KEY);
    if (m === 'light' || m === 'dark') return m;
  } catch { /* ignore */ }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function AppLayout() {
  const { state, currentUser } = useStore();
  const [mode, setMode] = useState<Mode>(readMode);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    document.documentElement.dataset.mode = mode;
    try { localStorage.setItem(THEME_KEY, mode); } catch { /* ignore */ }
  }, [mode]);

  const onAdd = (e: FormEvent) => {
    e.preventDefault();
    if (addUser(newName).ok) setNewName('');
  };

  const link = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-sm font-semibold ${isActive ? 'bg-primary text-on-primary' : 'text-fg hover:bg-surface'}`;

  return (
    <div className="min-h-screen bg-bg text-fg">
      <header className="sticky top-0 z-40 border-b border-border bg-bg">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
          <span className="text-lg font-bold text-fg">BorrowBoard</span>
          <nav className="flex gap-1">
            <NavLink to={ROUTES.browse} end className={link}>Browse</NavLink>
            <NavLink to={ROUTES.myStuff} className={link}>My Stuff</NavLink>
            <NavLink to={ROUTES.dashboard} className={link}>Dashboard</NavLink>
          </nav>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-2 text-sm text-muted">
              Acting as
              <select
                aria-label="Switch user"
                className="min-h-9 rounded-lg border border-border bg-surface px-2 text-sm font-semibold text-fg"
                value={currentUser?.id ?? ''}
                onChange={(e) => switchUser(e.target.value)}
              >
                {state.users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </label>
            <form onSubmit={onAdd} className="flex gap-1">
              <input
                aria-label="New user name"
                placeholder="Add user"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="min-h-9 w-28 rounded-lg border border-border bg-surface px-2 text-sm text-fg"
              />
              <button type="submit" className="min-h-9 rounded-lg border border-border bg-surface px-2 text-sm font-semibold text-fg">Add</button>
            </form>
            <button
              type="button"
              onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}
              className="min-h-9 rounded-lg border border-border bg-surface px-2 text-sm text-fg"
              aria-label="Toggle light or dark mode"
            >
              {mode === 'dark' ? 'Light' : 'Dark'}
            </button>
          </div>
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="mx-auto max-w-5xl px-4 py-6 text-xs text-muted">
        <button type="button" className="underline" onClick={() => window.confirm('Reset all demo data?') && resetDemoData()}>
          Reset demo data
        </button>
      </footer>
    </div>
  );
}
