import { useEffect, useState } from 'react';
import { createRequest, useStore } from '../../store';
import { addDaysLocal, formatDate, relativeDue } from '../../lib/dates';
import { Button, Field, Modal, inputCls } from './Modal';
import { useToast } from './Toast';
import { IconSend } from './Icons';

export function RequestModal({ itemId, onClose }: { itemId: string | null; onClose: () => void }) {
  const { state, currentUser, userName } = useStore();
  const toast = useToast();
  const item = itemId ? state.items.find((i) => i.id === itemId) : undefined;
  const [due, setDue] = useState(addDaysLocal(7));
  const [note, setNote] = useState('');

  useEffect(() => { if (itemId) { setDue(addDaysLocal(7)); setNote(''); } }, [itemId]);

  const send = () => {
    if (!item || !currentUser) return;
    if (toast.report(createRequest(item.id, currentUser.id, due, note), `Request sent to ${userName(item.ownerId)}. It's pending.`)) onClose();
  };

  return (
    <Modal
      open={!!item}
      onClose={onClose}
      title={item ? `Request ${item.name}` : 'Request'}
      size="sm"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={send} disabled={!due}><IconSend size={16} />Send request</Button></>}
    >
      {item && (
        <div className="grid gap-4">
          <p className="text-sm text-muted">Owner: <span className="font-semibold text-fg">{userName(item.ownerId)}</span></p>
          <Field label="Return by" hint={due ? `${formatDate(due)} · ${relativeDue(due)}` : undefined}>
            {/* no min attribute: past dates are allowed on purpose */}
            <input type="date" className={inputCls} value={due} onChange={(e) => setDue(e.target.value)} required />
          </Field>
          <Field label="Note to owner (optional)">
            <textarea className={`${inputCls} min-h-20`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What do you need it for?" />
          </Field>
        </div>
      )}
    </Modal>
  );
}
