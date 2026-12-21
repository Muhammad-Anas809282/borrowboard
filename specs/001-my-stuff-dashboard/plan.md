# Plan: Part B — My Stuff + Dashboard

## Stack
React 19 + Vite + TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), `react-router-dom`, `localStorage`. No backend. Deploy: Vercel/Netlify (`npm i`, `npm run build`).

## Structure
```
src/types/borrowboard.ts        shared (base)
src/routes.ts                   shared (base)
src/data/seed.ts                shared (base)
src/theme.css                   shared (base) – Simple theme tokens
src/components/StatusBadge.tsx  shared (base)
src/store/*                     OKASHA – store contract §5.4
src/pages/MyStuffPage.tsx       ANAS
src/components/MyStuff/*        ANAS – Section, IncomingRequests, PendingRequests,
                                       LoanList, LendDirectlyForm, RemindersBanner,
                                       CopyHandoffButton, Toast
src/pages/DashboardPage.tsx     ANAS
src/components/Dashboard/*      ANAS – StatCard, TrustScoreBadge
```

## Store dependency
Part B consumes only the §5.4 contract through `useStore()`: `state`, `approveRequest`, `declineRequest`, `markReturned`, `directLend`, `getItemStatus`, `isOverdue`, `isDueSoon`, `getTodayLocalYYYYMMDD`, `getTrustScore`, `getDashboardStats`.
Okasha's store was not in the repo at start. A minimal contract-conforming store was placed in `src/store/` **as a stand-in** so Part B can be built and gate-tested; Okasha's real store replaces it on merge (same names).

## Decisions
- Overdue and due-soon compare `YYYY-MM-DD` strings; today is built from local `getFullYear/getMonth/getDate`.
- Toasts are local to My Stuff (no global provider needed).
- Theme tokens via CSS variables mapped with `@theme inline`; mode set by `data-mode` on `<html>`.

## Risks
1. Okasha's store diverges from §5.4 → adapt in one hook file at merge.
2. Time: stretch cut first.
