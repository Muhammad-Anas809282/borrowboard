# BorrowBoard

Build the board that brings things back. List items, request them, approve, return, and see what is overdue. Data lives in `localStorage` (`borrowboard_v1`).

## Run (3 commands)

```
npm install
npm run dev
```

Production build: `npm run build` (output in `dist/`, SPA rewrites for Vercel `vercel.json` and Netlify `public/_redirects`).

## Pages
- `/` Browse: search, category filter, Available now, list/edit/delete, request
- `/my-stuff` My Stuff: overdue, incoming requests, borrowed, lent out, pending, lend directly
- `/dashboard` Dashboard: stats, most borrowed, most overdue, trust scores

Spec-Kit artifacts: `.specify/memory/constitution.md`, `specs/001-my-stuff-dashboard/`. AI log: `AI_NOTES.md`.
