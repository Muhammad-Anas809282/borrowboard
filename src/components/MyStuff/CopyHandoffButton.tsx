import { useState } from 'react';
import type { Loan } from '../../types/borrowboard';
import { getItemStatus, useStore } from '../../store';
import { formatDate } from '../../lib/dates';
import { Btn } from './Section';

export function CopyHandoffButton({ loan }: { loan: Loan }) {
  const { state, userName, itemName } = useStore();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const status = getItemStatus(loan.itemId, state) === 'overdue' ? 'OVERDUE' : 'Lent out';
    const text = [
      'BorrowBoard handoff',
      `Item: ${itemName(loan.itemId)}`,
      `Owner: ${userName(loan.ownerId)}`,
      `Borrower: ${userName(loan.borrowerId)}`,
      `Due: ${formatDate(loan.dueDate)}`,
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
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <Btn variant="ghost" onClick={copy}>
      {copied ? 'Copied' : 'Copy handoff'}
    </Btn>
  );
}
