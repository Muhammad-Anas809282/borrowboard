// Shared UI controller: item drawer, item form, request form. Any page can call useUi().openItem(id).
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { ItemDrawer } from './ItemDrawer';
import { ItemFormModal } from './ItemFormModal';
import { RequestModal } from './RequestModal';
import { useStore } from '../../store';

type Ctx = {
  openItem: (id: string) => void;
  openAddItem: () => void;
  openEditItem: (id: string) => void;
  openRequest: (id: string) => void;
};
const UiCtx = createContext<Ctx | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const { state } = useStore();
  const [drawerId, setDrawerId] = useState<string | null>(null);
  const [form, setForm] = useState<{ open: boolean; itemId?: string }>({ open: false });
  const [requestId, setRequestId] = useState<string | null>(null);

  const openItem = useCallback((id: string) => setDrawerId(id), []);
  const openAddItem = useCallback(() => setForm({ open: true }), []);
  const openEditItem = useCallback((id: string) => setForm({ open: true, itemId: id }), []);
  const openRequest = useCallback((id: string) => setRequestId(id), []);

  const editing = form.itemId ? state.items.find((i) => i.id === form.itemId) : undefined;

  return (
    <UiCtx.Provider value={{ openItem, openAddItem, openEditItem, openRequest }}>
      {children}
      <ItemDrawer itemId={drawerId} onClose={() => setDrawerId(null)} />
      <ItemFormModal open={form.open} item={editing} onClose={() => setForm({ open: false })} />
      <RequestModal itemId={requestId} onClose={() => setRequestId(null)} />
    </UiCtx.Provider>
  );
}

export function useUi(): Ctx {
  const c = useContext(UiCtx);
  if (!c) throw new Error('useUi must be used inside UiProvider');
  return c;
}
