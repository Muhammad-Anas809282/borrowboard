# AI Use Notes — BorrowBoard (Part B: Anas)

## Strategy
Spec-driven with Spec-Kit Plus + Claude Code: `borrowboard_spec.md` → constitution (`.specify/memory/constitution.md`) → spec → plan → tasks (`specs/001-my-stuff-dashboard/`) → implement → browser gate test.

## Key prompts
1. "Build Part B (My Stuff + Dashboard) from borrowboard_spec.md; follow the §5.4 store contract; only touch MyStuff/Dashboard files."
2. "Run the judge's 10-step script in the browser against fresh data and report each step."

## What AI built
- My Stuff: Overdue, Incoming requests (Approve/Decline + trust badge), Borrowed, Lent out (Mark returned), My pending requests, Lend directly form, toasts, empty states.
- Stretch: due-soon banner (today … +2 days), trust score, Dashboard (stats, most borrowed, most overdue borrowers), Copy handoff summary.
- Stand-ins so the gate could run before Okasha's code landed: `src/store/index.ts`, `src/components/Layout/AppLayout.tsx`, `src/pages/BrowsePage.tsx` (marked STAND-IN, same §5.4 names).

## Edge cases caught and fixed
- **Timezone date math:** `new Date('2026-12-21')` parses as UTC and can shift a day in PKT. All dates are local `YYYY-MM-DD` strings built from `getFullYear/getMonth/getDate`; overdue = `dueDate < today` (strict, so due today is not overdue).
- **Double-booking lock:** `approveRequest` refuses if an active loan exists, creates one loan, and auto-declines every other pending request on that item. `directLend` does the same. Browse hides Request on lent/overdue items.
- **Overdue for both users:** the Overdue section lists active loans where the current user is owner OR borrower.
- **Past dates:** no `min` on any date input (judge step 7).
- **Refresh persistence:** single key `borrowboard_v1`, `try/catch` on read/write, corrupted JSON falls back to seed.
- **Delete safety:** deleting an item drops its pending requests and waitlist entries and closes active loans (history kept for trust score); missing IDs render as "Removed item / Unknown user".
- **Seed dates relative to today** so the sample overdue and due-soon loans stay correct on demo day.

## Verified (browser, fresh localStorage, 2026-12-21)
Steps 1–10 of the judge script all passed, including refresh persistence. `npm run build` passes.
