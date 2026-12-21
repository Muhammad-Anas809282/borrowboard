import { useState } from 'react';
import type { Loan } from '../types/borrowboard';
import { approveRequest, declineRequest, getTrustScore, isOverdue, markReturned, useStore } from '../store';
import { formatDate, relativeDue } from '../lib/dates';
import { StatusBadge } from '../components/StatusBadge';
import { Row, Section } from '../components/MyStuff/Section';
import { LendDirectlyForm } from '../components/MyStuff/LendDirectlyForm';
import { RemindersBanner } from '../components/MyStuff/RemindersBanner';
import { CopyHandoffButton } from '../components/MyStuff/CopyHandoffButton';
import { TrustScoreBadge } from '../components/Dashboard/TrustScoreBadge';
import { Avatar } from '../components/shared/Avatar';
import { Button, ConfirmDialog } from '../components/shared/Modal';
import { useToast } from '../components/shared/Toast';
import { useUi } from '../components/shared/UiProvider';
import { CountUp } from '../components/shared/motion';
import { IconAlert, IconBox, IconCheck, IconHand, IconInbox, IconReturn, IconSend, IconShield, IconX } from '../components/shared/Icons';

type Pending = { kind: 'return'; loanId: string; label: string } | { kind: 'decline'; requestId: string; label: string } | null;

export default function MyStuffPage() {
  const { state, currentUser, userName, itemName } = useStore();
  const toast = useToast();
  const ui = useUi();
  const [confirm, setConfirm] = useState<Pending>(null);
  const me = currentUser?.id ?? '';

  if (!currentUser) return <p className="p-6 text-muted">Add a user to get started.</p>;

  const myItemIds = new Set(state.items.filter((i) => i.ownerId === me).map((i) => i.id));
  const incoming = state.requests.filter((r) => r.status === 'pending' && myItemIds.has(r.itemId));
  const outgoing = state.requests.filter((r) => r.status === 'pending' && r.borrowerId === me);
  const active = state.loans.filter((l) => !l.returnedAt);
  const mine = active.filter((l) => l.ownerId === me || l.borrowerId === me);
  const borrowed = active.filter((l) => l.borrowerId === me);
  const lent = active.filter((l) => l.ownerId === me);
  const overdue = mine.filter((l) => isOverdue(l.dueDate));
  const ownerOf = (itemId: string) => state.items.find((i) => i.id === itemId)?.ownerId ?? '';
  const trust = getTrustScore(me, state);

  const stats = [
    { label: 'Overdue', value: overdue.length, Icon: IconAlert, alert: overdue.length > 0 },
    { label: 'Requests to review', value: incoming.length, Icon: IconInbox, alert: false },
    { label: 'Borrowed', value: borrowed.length, Icon: IconBox, alert: false },
    { label: 'Lent out', value: lent.length, Icon: IconHand, alert: false },
  ];

  const loanRow = (l: Loan, role: 'owner' | 'borrower') => {
    const late = isOverdue(l.dueDate);
    const other = role === 'owner' ? l.borrowerId : l.ownerId;
    return (
      <Row key={`${role}-${l.id}`} tone={late ? 'overdue' : undefined}>
        <div className="flex min-w-0 items-center gap-3">
          <Avatar id={other} name={userName(other)} />
          <div className="min-w-0">
            <button type="button" onClick={() => ui.openItem(l.itemId)} className="flex flex-wrap items-center gap-2 text-left">
              <span className="font-semibold text-fg hover:underline">{itemName(l.itemId)}</span>
              <StatusBadge status={late ? 'overdue' : 'lent'} />
            </button>
            <p className="mt-0.5 text-sm text-muted">{role === 'owner' ? `With ${userName(other)}` : `From ${userName(other)}`}</p>
            <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs">
              <span className="text-muted">Due {formatDate(l.dueDate)}</span>
              <span className={late ? 'font-semibold text-overdue' : 'font-semibold text-lent'}>{relativeDue(l.dueDate)}</span>
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          <CopyHandoffButton loan={l} />
          {l.ownerId === me && (
            <Button size="sm" onClick={() => setConfirm({ kind: 'return', loanId: l.id, label: itemName(l.itemId) })}>
              <IconReturn size={14} />Mark returned
            </Button>
          )}
        </div>
      </Row>
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <div data-stagger className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-surface p-4">
        <Avatar id={me} name={currentUser.name} size="lg" />
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold text-fg">{currentUser.name}</p>
          <p className="text-sm text-muted">{currentUser.campusTag ?? 'Campus member'} · {myItemIds.size} items listed</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted"><IconShield size={16} />Borrower trust <TrustScoreBadge userId={me} /></div>
        {trust.onTime + trust.late > 0 && <p className="w-full text-xs text-muted sm:w-auto">{trust.onTime} on time · {trust.late} late</p>}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ label, value, Icon, alert }) => (
          <div key={label} data-stagger className={`rounded-2xl border p-4 ${alert ? 'border-overdue bg-overdue-bg' : 'border-border bg-surface'}`}>
            <div className="flex items-center justify-between">
              <span className={`text-sm ${alert ? 'text-overdue' : 'text-muted'}`}>{label}</span>
              <Icon size={18} className={alert ? 'text-overdue' : 'text-muted'} />
            </div>
            <CountUp value={value} className={`mt-2 block text-3xl font-bold tabular-nums ${alert ? 'text-overdue' : 'text-fg'}`} />
          </div>
        ))}
      </div>

      <RemindersBanner loans={mine} />

      <Section id="overdue" title="Overdue" count={overdue.length} tone="overdue" icon={<IconAlert size={16} />} empty="Nothing overdue" emptyText="Every loan you are part of is on time.">
        {overdue.map((l) => loanRow(l, l.ownerId === me ? 'owner' : 'borrower'))}
      </Section>

      <Section title="Incoming requests" count={incoming.length} icon={<IconInbox size={16} />} empty="No requests yet" emptyText="When someone asks for your items, approve or decline here.">
        {incoming.map((r) => (
          <Row key={r.id}>
            <div className="flex min-w-0 items-center gap-3">
              <Avatar id={r.borrowerId} name={userName(r.borrowerId)} />
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-fg">{userName(r.borrowerId)}</span>
                  <TrustScoreBadge userId={r.borrowerId} />
                </p>
                <p className="mt-0.5 text-sm text-muted">wants <button type="button" onClick={() => ui.openItem(r.itemId)} className="font-medium text-fg hover:underline">{itemName(r.itemId)}</button> until {formatDate(r.dueDate)}</p>
                {r.note && <p className="mt-1 text-xs italic text-muted">"{r.note}"</p>}
              </div>
            </div>
            <div className="flex gap-2 sm:justify-end">
              <Button size="sm" variant="ghost" onClick={() => setConfirm({ kind: 'decline', requestId: r.id, label: `${userName(r.borrowerId)}'s request for ${itemName(r.itemId)}` })}><IconX size={14} />Decline</Button>
              <Button size="sm" onClick={() => toast.report(approveRequest(r.id), `Approved. ${itemName(r.itemId)} is now lent to ${userName(r.borrowerId)}.`)}><IconCheck size={14} />Approve</Button>
            </div>
          </Row>
        ))}
      </Section>

      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="Borrowed" count={borrowed.length} icon={<IconBox size={16} />} empty="Not borrowing anything" emptyText="Find something on Browse and send a request.">
          {borrowed.map((l) => loanRow(l, 'borrower'))}
        </Section>
        <Section title="Lent out" count={lent.length} icon={<IconHand size={16} />} empty="Nothing lent out" emptyText="Approve a request or lend directly below.">
          {lent.map((l) => loanRow(l, 'owner'))}
        </Section>
      </div>

      <Section title="My pending requests" count={outgoing.length} icon={<IconSend size={16} />} empty="No pending requests" emptyText="Requests you send wait here for the owner.">
        {outgoing.map((r) => (
          <Row key={r.id}>
            <div className="flex min-w-0 items-center gap-3">
              <Avatar id={ownerOf(r.itemId)} name={userName(ownerOf(r.itemId))} />
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2"><span className="font-semibold text-fg">{itemName(r.itemId)}</span><StatusBadge status="pending" /></p>
                <p className="mt-0.5 text-sm text-muted">Waiting on {userName(ownerOf(r.itemId))} · return by {formatDate(r.dueDate)}</p>
              </div>
            </div>
          </Row>
        ))}
      </Section>

      <section data-stagger className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="mb-3 flex items-center gap-2">
          <span className="grid size-8 place-items-center rounded-lg bg-bg text-muted"><IconHand size={16} /></span>
          <div>
            <h2 className="text-base font-semibold text-fg">Lend directly</h2>
            <p className="text-xs text-muted">Handed something over in person? Record it. Past due dates show as overdue right away.</p>
          </div>
        </div>
        <LendDirectlyForm />
      </section>

      <ConfirmDialog
        open={confirm !== null}
        onClose={() => setConfirm(null)}
        title={confirm?.kind === 'return' ? `Mark ${confirm.label} as returned?` : 'Decline this request?'}
        message={confirm?.kind === 'return' ? 'The loan closes and the item becomes available to everyone again.' : `${confirm?.label ?? ''} will be declined. They can request again later.`}
        confirmLabel={confirm?.kind === 'return' ? 'Yes, it is back' : 'Decline request'}
        danger={confirm?.kind === 'decline'}
        onConfirm={() => {
          if (confirm?.kind === 'return') toast.report(markReturned(confirm.loanId), `${confirm.label} is back and available`);
          if (confirm?.kind === 'decline') toast.report(declineRequest(confirm.requestId), 'Request declined');
        }}
      />
    </div>
  );
}
