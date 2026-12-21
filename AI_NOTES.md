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

## Round 2: redesign (Anas: "no alerts, smoother, real dataset, more features")
- Removed every `window.prompt/confirm`: shared accessible `Modal`/`ConfirmDialog` (Esc, backdrop, focus), global `ToastProvider` (aria-live).
- App shell: left sidebar (desktop), bottom tab bar (mobile), top bar with page title, Ctrl/Cmd+K command palette, notifications bell (incoming, overdue, due soon; unread per user).
- Dataset: `public/data/campus-seed.json` (10 users, 30 items, 24 loans, 8 requests) fetched on first visit with a loading skeleton; day offsets are converted to local `YYYY-MM-DD`; falls back to the inline seed if the fetch fails.
- GSAP (`gsap` + `@gsap/react`) inside `gsap.matchMedia`: page transitions, staggered cards, count-up numbers, slide-in item drawer. Reduced motion skips all of it.
- Features: item detail drawer with loan history timeline, waitlist, photo upload compressed to ~320px JPEG, sorting (newest, A–Z, most borrowed), activity feed, trust leaderboard, due-soon list, CSV export of loans.
- Edge case caught: after installing GSAP the dev server served two React copies ("Invalid hook call"). Fixed by restarting Vite with `--force`. Production build was never affected.
- Judge 10-step script re-run on the new UI with fresh data: all pass.

## Round 3: UX round (Anas: "mobile layouts alag, cursor on links, details not in a sidebar, search on top, more features, add taste")
- Pointer cursor on every clickable element via one global CSS rule; `not-allowed` on disabled controls.
- Search moved to the top header (Ctrl/Cmd+K or `/` focuses it) with live results for items, people and pages; full-screen search on mobile.
- Item details are now a full page (`/items/:id`) with loan history, similar items and a sticky mobile action bar. The slide-in drawer is gone.
- Separate mobile design: compact top bar, bottom tab bar with a centre "List item" button, bottom-sheet modals and dropdowns, 44px touch targets, scrollable category chips.
- Native `<select>` replaced by a themed, keyboard-accessible `Dropdown` (arrows, Enter, Esc, type-ahead; bottom sheet on mobile).
- New: profile pages (`/users/:id`), saved items, status and owner filters, "Due back soonest" sort, "Request again" on returned items.
- Taste pass (redesign-existing-projects skill): Geist variable font, balanced headings, tabular numbers, squircle avatars, fewer boxed cards in Browse.
- Bug fixed: Dashboard "Items listed" and the Browse count could disagree. The count-up animation kept its old number when the value changed mid-animation (and rAF pauses in background tabs). It now always writes the exact final value.
- Judge 10-step script plus a count check (add an item, Browse and Dashboard both go up by 1) pass on fresh data.

## Round 4: fixes from Anas's testing
- "Available now" hid items that only had pending requests, although others could still request them. The filter (and the Available counts) now mean "no active loan", and cards show "N requests pending · you can still request it".
- Waitlist: a returned item only produced a toast for whoever clicked. Now every waitlisted user gets a persistent bell notification ("X is available again. You were on the waitlist."), derived from store data (waitlist entry + loan returned after joining), with unread dots, mark-as-read on click and "Mark all read".
