import type { Loan } from '../types/borrowboard';
import { approveRequest, declineRequest, getTodayLocalYYYYMMDD, isOverdue, markReturned, useStore } from '../store';
import { formatDate } from '../lib/dates';
import { StatusBadge } from '../components/StatusBadge';
import { Btn, Row, Section } from '../components/MyStuff/Section';
import { useToast } from '../components/MyStuff/useToast';
import { LendDirectlyForm } from '../components/MyStuff/LendDirectlyForm';
import { RemindersBanner } from '../components/MyStuff/RemindersBanner';
import { CopyHandoffButton } from '../components/MyStuff/CopyHandoffButton';
import { TrustScoreBadge } from '../components/Dashboard/TrustScoreBadge';

function dueText(dueDate: string) {
  const today = getTodayLocalYYYYMMDD();
  if (dueDate === today) return 'Due today';
  return `${isOverdue(dueDate) ? 'Was due' : 'Due'} ${formatDate(dueDate)}`;
}

export default function MyStuffPage() {
  const { state, currentUser, userName, itemName } = useStore();
  const toast = useToast();
  const me = currentUser?.id ?? '';

  const myItemIds = new Set(state.items.filter((i) => i.ownerId === me).map((i) => i.id));
  const incoming = state.requests.filter((r) => r.status === 'pending' && myItemIds.has(r.itemId));
  const outgoing = state.requests.filter((r) => r.status === 'pending' && r.borrowerId === me);
  const active = state.loans.filter((l) => !l.returnedAt);
  const mine = active.filter((l) => l.ownerId === me || l.borrowerId === me);
  const borrowed = active.filter((l) => l.borrowerId === me);
  const lent = active.filter((l) => l.ownerId === me);
  const overdue = mine.filter((l) => isOverdue(l.dueDate));
  const ownerOf = (itemId: string) => state.items.find((i) => i.id === itemId)?.ownerId ?? '';

  const loanRow = (l: Loan, role: 'owner' | 'borrower') => {
    const late = isOverdue(l.dueDate);
    return (
      <Row key={`${role}-${l.id}`}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold text-fg">{itemName(l.itemId)}</span>
            <StatusBadge status={late ? 'overdue' : 'lent'} />
          </div>
          <p className="mt-1 text-sm text-muted">
            {role === 'owner' ? `Borrowed by ${userName(l.borrowerId)}` : `Owned by ${userName(l.ownerId)}`} · {dueText(l.dueDate)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyHandoffButton loan={l} />
          {l.ownerId === me && (
            <Btn onClick={() => toast.report(markReturned(l.id), `${itemName(l.itemId)} marked returned`)}>Mark returned</Btn>
          )}
        </div>
      </Row>
    );
  };

  if (!currentUser) {
    return <p className="p-6 text-muted">Add a user to get started.</p>;
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 py-6">
      <header>
        <h1 className="text-2xl font-bold text-fg">My Stuff</h1>
        <p className="text-sm text-muted">Everything {currentUser.name} has lent, borrowed or asked for.</p>
      </header>

      <RemindersBanner loans={mine} />

      <Section id="overdue" title="Overdue" count={overdue.length} tone="overdue" empty="Nothing overdue. Nice.">
        {overdue.map((l) => loanRow(l, l.ownerId === me ? 'owner' : 'borrower'))}
      </Section>

      <Section title="Incoming requests" count={incoming.length} empty="No one has asked for your items yet.">
        {incoming.map((r) => (
          <Row key={r.id}>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-fg">{itemName(r.itemId)}</span>
                <StatusBadge status="pending" />
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
                <span>{userName(r.borrowerId)} wants it · {dueText(r.dueDate)}</span>
                <TrustScoreBadge userId={r.borrowerId} />
              </p>
              {r.note && <p className="mt-1 text-sm text-muted">"{r.note}"</p>}
            </div>
            <div className="flex gap-2">
              <Btn variant="ghost" onClick={() => toast.report(declineRequest(r.id), 'Request declined')}>Decline</Btn>
              <Btn onClick={() => toast.report(approveRequest(r.id), `Approved: ${itemName(r.itemId)} is now lent out`)}>Approve</Btn>
            </div>
          </Row>
        ))}
      </Section>

      <div className="grid gap-5 lg:grid-cols-2">
        <Section title="Borrowed" count={borrowed.length} empty="You are not borrowing anything right now.">
          {borrowed.map((l) => loanRow(l, 'borrower'))}
        </Section>
        <Section title="Lent out" count={lent.length} empty="None of your items are out right now.">
          {lent.map((l) => loanRow(l, 'owner'))}
        </Section>
      </div>

      <Section title="My pending requests" count={outgoing.length} empty="You have no requests waiting for approval.">
        {outgoing.map((r) => (
          <Row key={r.id}>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-fg">{itemName(r.itemId)}</span>
                <StatusBadge status="pending" />
              </div>
              <p className="mt-1 text-sm text-muted">Waiting on {userName(ownerOf(r.itemId))} · {dueText(r.dueDate)}</p>
            </div>
          </Row>
        ))}
      </Section>

      <section className="rounded-xl border border-border bg-surface p-4 sm:p-5">
        <h2 className="mb-1 text-base font-semibold text-fg">Lend directly</h2>
        <p className="mb-3 text-sm text-muted">Handed something over in person? Record it here. Past due dates show as overdue right away.</p>
        <LendDirectlyForm onResult={toast.report} />
      </section>

      {toast.view}
    </div>
  );
}
