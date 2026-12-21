import type { Loan } from '../../types/borrowboard';
import { getItemStatus, useStore } from '../../store';
import { formatDate, relativeDue } from '../../lib/dates';
import { Button } from '../shared/Modal';
import { useToast } from '../shared/Toast';
import { IconCopy } from '../shared/Icons';

export function CopyHandoffButton({ loan, size = 'sm' }: { loan: Loan; size?: 'sm' | 'md' }) {
  const { state, userName, itemName } = useStore();
  const toast = useToast();

  const copy = async () => {
    const status = getItemStatus(loan.itemId, state) === 'overdue' ? 'OVERDUE' : 'Lent out';
    const text = [
      `📦 BorrowBoard handoff`,
      `Item: ${itemName(loan.itemId)}`,
      `Owner: ${userName(loan.ownerId)}`,
      `Borrower: ${userName(loan.borrowerId)}`,
      `Due: ${formatDate(loan.dueDate)} (${relativeDue(loan.dueDate)})`,
      `Status: ${status}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    toast.push('Handoff summary copied. Paste it in WhatsApp.', 'info');
  };

  return <Button size={size} variant="ghost" onClick={copy} title="Copy a chat-ready summary"><IconCopy size={14} />Copy handoff</Button>;
}
