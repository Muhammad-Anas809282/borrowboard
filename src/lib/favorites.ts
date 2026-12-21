// Saved items per user. UI preference only, kept outside the lending store.
import { useSyncExternalStore } from 'react';

const KEY = 'borrowboard_favs_v1';
type Favs = Record<string, string[]>;

function read(): Favs {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

let favs: Favs = read();
const listeners = new Set<() => void>();

export function toggleFavorite(userId: string, itemId: string): boolean {
  const list = new Set(favs[userId] ?? []);
  const added = !list.has(itemId);
  if (added) list.add(itemId);
  else list.delete(itemId);
  favs = { ...favs, [userId]: [...list] };
  try { localStorage.setItem(KEY, JSON.stringify(favs)); } catch { /* ignore */ }
  listeners.forEach((l) => l());
  return added;
}

export function useFavorites(userId: string): Set<string> {
  const all = useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l); },
    () => favs,
    () => favs,
  );
  return new Set(all[userId] ?? []);
}
