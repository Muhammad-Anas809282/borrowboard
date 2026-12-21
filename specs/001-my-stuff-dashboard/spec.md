# Feature Spec: Part B — My Stuff + Dashboard (Anas)

Branch: `001-my-stuff-dashboard` · Source: `borrowboard_spec.md` §2, §3, §4, §6 · Status: Ready

## User Stories

### US1 — See and act on my lending (P1)
As the current user I open **My Stuff** and see five sections: Incoming requests, My pending requests, Borrowed, Lent out, Overdue.
- **AC1** Incoming requests lists pending requests on items I own, with borrower name, due date and trust score. **Approve** creates a loan (item becomes Lent out) and auto-declines other pending requests on that item; **Decline** sets the request to declined. Both show a toast.
- **AC2** My pending requests lists my own pending requests (item, owner, due date).
- **AC3** Borrowed lists my active loans as borrower; Lent out lists my active loans as owner, each with **Mark Returned** (owner only). Mark Returned closes the loan, the item becomes Available, and it leaves the borrower's Borrowed list.
- **AC4** Overdue lists every active loan where I am owner OR borrower and `dueDate < today (local)`. It is visible to both people (judge step 7).
- **AC5** Every section has an empty state. Missing users or items render as "Unknown user / Removed item" without crashing.

### US2 — Lend directly (P1, judge step 7)
- **AC1** A "Lend directly" form on My Stuff: pick one of my available items, a borrower (any other user), a due date with no `min`. Submitting creates an active loan immediately. A past date shows Overdue for both users at once.
- **AC2** Items that are lent or overdue are not offered.

### US3 — Due-soon reminders (P2, stretch)
Banner on My Stuff listing active loans (mine as owner or borrower) due today to +2 days.

### US4 — Trust score (P2, stretch)
Badge per borrower: on-time returns vs late or currently overdue loans. "New" when no history.

### US5 — Dashboard (P3, stretch)
Stats: total items, active loans, overdue count, pending requests. Most borrowed items. Most overdue borrowers.

### US6 — Copy handoff summary (P3, stretch)
Button on an active loan copies: item, owner, borrower, due date, status.

## Edge Cases
- Due date today is NOT overdue (strict `<`).
- Approve when the item already has an active loan: refused with an error toast.
- Item deleted while a request or loan references it: row shows "Removed item", no crash.
- Refresh keeps all state (store persists).
- Switching user updates every section immediately.

## Out of Scope (Okasha)
Store implementation, layout, Switch/Add User, Browse, item CRUD, request modal, waitlist, photos.
