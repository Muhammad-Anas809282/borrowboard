# BorrowBoard Constitution

Source: `borrowboard_spec.md` (sections 1–7). Version 1.0.0 · Ratified 2026-12-21.

## Core Principles (non-negotiable)

### I. Single Source of Truth
One shared store persisted to `localStorage` under the single key `borrowboard_v1`. Every read and write goes through store functions, guarded with `try/catch` and tolerant of missing or corrupted JSON. No page keeps its own copy of shared data.

### II. ID-Based Relations
Records link only by `ownerId`, `borrowerId`, `itemId`, `requestId`, `loanId`. Names are display-only. Any lookup by ID must survive a missing record (show a fallback label, never crash).

### III. Computed Status Only
Item status (`available | pending | lent | overdue`) is derived by `getItemStatus(itemId)` from active loans, pending requests and today's local date. No stored overdue flag.

### IV. Exact Overdue Rule
An active loan is overdue when `dueDate < getTodayLocalYYYYMMDD()`, comparing local `YYYY-MM-DD` strings. Never `new Date("YYYY-MM-DD")`. Date inputs for borrowing or lending carry no `min` attribute: past dates must work.

### V. No Double-Booking
Approving a request creates exactly one active loan, auto-declines other pending requests for that item, and blocks new requests while the loan is active. Waitlist is a separate action.

### VI. Zero Hard-Coding
Every feature works identically on users and items the judges type live. Seed data exists only so the first screen is not empty.

### VII. Safe Deletes and Media
Deleting an item cleans up linked requests, waitlist entries and active loans. Photos are compressed or given as URLs so `localStorage` never hits its quota.

### VIII. Simple Theme
Light and Dark via `data-mode` on `<html>` (key `borrowboard_theme_v1`), Tailwind v4 CSS variables with `@theme inline`. Components use semantic classes only (`bg-bg`, `bg-surface`, `text-fg`, `text-muted`, `bg-primary text-on-primary`, status pairs). No raw colors, no `dark:` variants. Never two colors inside one heading or sentence.

## Team Boundaries
- Okasha: `src/store/*`, `src/components/Layout/*`, `src/pages/BrowsePage.*`, `src/components/Browse/*`.
- Anas: `src/pages/MyStuffPage.*`, `src/components/MyStuff/*`, `src/pages/DashboardPage.*`, `src/components/Dashboard/*`.
- Shared base commit (change only by agreement): `src/types/borrowboard.ts`, `src/routes.ts`, `src/data/seed.ts`, `src/theme.css`, `src/components/StatusBadge.tsx`.

## Priority
Core lending loop and the "Test Calculator" gate before any stretch work. Stretch is cut before core is compromised.

## Governance
This constitution overrides other guidance for this repo. Amendments need agreement from both team members and a version bump.
