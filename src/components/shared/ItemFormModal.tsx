import { useEffect, useState, type FormEvent } from 'react';
import { CATEGORIES, type Category, type Item } from '../../types/borrowboard';
import { addItem, editItem, useStore } from '../../store';
import { compressImage } from '../../lib/image';
import { Button, Field, Modal, inputCls } from './Modal';
import { useToast } from './Toast';
import { CategoryTile } from './CategoryTile';
import { IconImage, IconTrash } from './Icons';

/** Add or edit an item. Photo is compressed to a ~320px JPEG before it reaches localStorage. */
export function ItemFormModal({ open, onClose, item }: { open: boolean; onClose: () => void; item?: Item }) {
  const { currentUser } = useStore();
  const toast = useToast();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<Category>('Electronics');
  const [description, setDescription] = useState('');
  const [photo, setPhoto] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName(item?.name ?? '');
    setCategory(item?.category ?? 'Electronics');
    setDescription(item?.description ?? '');
    setPhoto(item?.photoDataUrl);
  }, [open, item]);

  const onFile = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try { setPhoto(await compressImage(f)); } catch (e) { toast.push((e as Error).message, 'error'); }
    setBusy(false);
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!currentUser) return;
    const data = { name: name.trim(), category, description: description.trim() || undefined, photoDataUrl: photo };
    const ok = item
      ? toast.report(editItem(item.id, data), `Saved changes to ${data.name}`)
      : toast.report(addItem({ ...data, ownerId: currentUser.id }), `Listed ${data.name}`);
    if (ok) onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={item ? 'Edit item' : 'List an item'}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={() => submit()} disabled={!name.trim() || busy}>{item ? 'Save changes' : 'List item'}</Button></>}
    >
      <form onSubmit={submit} className="grid gap-4">
        <Field label="Item name">
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Test Calculator" required />
        </Field>
        <Field label="Category">
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Category">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={category === c}
                onClick={() => setCategory(c)}
                className={`min-h-9 rounded-full border px-3 text-sm font-medium transition-colors ${category === c ? 'border-primary bg-primary text-on-primary' : 'border-border bg-surface text-fg hover:border-primary'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Description (optional)">
          <textarea className={`${inputCls} min-h-20`} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Condition, what's included…" />
        </Field>
        <div className="grid grid-cols-[96px_1fr] items-center gap-3">
          <CategoryTile category={category} photo={photo} className="h-24" />
          <div className="flex flex-col gap-2">
            <label className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-semibold text-fg hover:border-primary">
              <IconImage size={16} />{busy ? 'Compressing…' : photo ? 'Change photo' : 'Add photo (optional)'}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
            </label>
            {photo && <button type="button" onClick={() => setPhoto(undefined)} className="inline-flex w-fit items-center gap-1 text-xs text-muted hover:text-fg"><IconTrash size={14} />Remove photo</button>}
            <p className="text-xs text-muted">Resized to a small thumbnail so it fits in browser storage.</p>
          </div>
        </div>
        <button type="submit" className="hidden" tabIndex={-1} aria-hidden="true" />
      </form>
    </Modal>
  );
}
