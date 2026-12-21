# Tasks: Part B — My Stuff + Dashboard

## Phase 0 — Base commit (shared)
- [x] T001 Tailwind v4 plugin in `vite.config.ts`; Simple theme tokens in `src/theme.css`
- [x] T002 Types `src/types/borrowboard.ts` (spec §5.2)
- [x] T003 Routes `src/routes.ts` (`/`, `/my-stuff`, `/dashboard`)
- [x] T004 Seed `src/data/seed.ts` (3 users, items, 1 active loan, 1 overdue loan, 1 pending request; dates relative to today)
- [x] T005 `StatusBadge` (available, pending, lent, overdue, returned)
- [x] T006 Stand-in store per §5.4 in `src/store/` (to be replaced by Okasha's)

## Phase 1 — US1 + US2 core (Anas)
- [x] T010 `MyStuffPage` with five sections and empty states
- [x] T011 IncomingRequests: Approve / Decline + toasts
- [x] T012 PendingRequests (outgoing)
- [x] T013 LoanList for Borrowed and Lent out; Mark Returned (owner only)
- [x] T014 Overdue section for owner AND borrower
- [x] T015 LendDirectlyForm (no `min` on date)

## Gate — Test Calculator (spec §7)
- [x] T020 Run gate in browser: request → approve → blocked for C → return → refresh → past-date overdue for both

## Phase 2 — Stretch (only after gate)
- [x] T030 RemindersBanner (today … +2 days)
- [x] T031 TrustScoreBadge on incoming requests and dashboard
- [x] T032 DashboardPage: stats, most borrowed, most overdue
- [x] T033 CopyHandoffButton

## Phase 3 — Wrap-up
- [x] T040 `npm run build` passes
- [x] T041 `AI_NOTES.md`
