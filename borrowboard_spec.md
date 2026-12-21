# BorrowBoard — Complete Technical Specification & Team Build Plan

> **Purpose:** Feed this specification directly into Claude to generate the project constitution, implementation spec, technical plan, and two conflict-free task lists (**Part A: Okasha** and **Part B: Anas**).

---

## 1. Challenge Context & Judging Rubric

- **Event:** TECHX AI 2026 · Vibe Coding Challenge (Tech Battalion Society, Dept. of Computer Science, NHU · Teknifest Pakistan 4.0)
- **Product:** **BorrowBoard** — *"Build the board that brings things back"*
- **Problem Statement:** Things get lent out on campus and never come back. Build a web app where students list items they can lend, others request them, and everyone can clearly see what is out, who has it, and when it is due.
- **Team:** 2 members — **Okasha** & **Anas**
- **Timeline:** 3 hours / 180 minutes total
  - `0:00 – 0:05` Brief & handout reveal (5 min)
  - `0:05 – 2:50` Build time (**Submission deadline: 2:50**)
  - `3:00 – 3:30` Demos (2 min each) + live judge test script & Q&A
- **Submission Requirements:**
  1. Live deployed link (preferred: Vercel / Netlify / Bolt / Lovable) OR runnable project with **3 commands or fewer**
  2. Source code (repository link or zip)
  3. 2-minute demo (live slot or video) covering full lending loop + overdue case
- **Rules:**
  - All AI tools allowed; pre-work before start does not count (general templates/libraries OK)
  - Backend is optional (`localStorage` is accepted and **recommended** over in-memory state so Step 10 persistence passes)
  - Pre-fill app with realistic sample data so judges do not see an empty screen

### Scoring Rubric (100 Marks Total)
| Criterion | Marks | Focus |
| :--- | :---: | :--- |
| **Functionality** *(Tie-break #1)* | 25 | Live 10-step test script run on the **judge's fresh data** |
| **Problem Solving** *(Tie-break #2)* | 15 | Complete lending loop (`list → request → approve → return`) + overdue tracking is central |
| **User Flow / Story** | 15 | Coherent journey, obvious statuses (`available`, `pending`, `lent`, `overdue`, `returned`), no dead ends |
| **UI/UX** | 15 | Intuitive without instructions, few steps, clear status colors/labels, empty states, responsive layout |
| **AI Use** | 10 | Deliberate strategy, prompt log kept, team can explain what AI built, changed, and why |
| **Creativity** | 10 | Original, high-quality stretch features (quality over quantity) |
| **Presentation** | 10 | Clear 2-minute demo showing full loop + overdue item, plus solid Q&A |

> **Critical Hard-Coding Warning:** Judges type their own users and items live. If the core flow fails with data the judge just typed, **Functionality is capped at 12.5 / 25 marks**. Build real dynamic state—zero scripted walkthroughs or hardcoded item names.

---

## 2. Core Requirements (Must-Haves) & Overdue Rule

1. **List an Item:** Add an item with at least `name`, `category`, and `owner` (linked via `ownerId`). Owners can **edit** or **remove** their own items.
2. **Browse & Search:** View all items, search by name (case-insensitive substring match), filter by `category`, and filter by **"Available now"**.
3. **Request an Item:** A borrower picks an available item and selects a return/due date. **Past dates MUST be allowed** (do **not** set a `min` attribute on the date input) so judges can test overdue behavior.
4. **Approve or Decline:** The owner approves or declines each request. Once approved, an active loan is created, the item shows as **Lent out**, and **cannot be requested by anyone else** (double-booking must be blocked).
5. **Return Tracking & Exact Overdue Rule:** The owner marks a lent item **Returned**, closing the loan and making the item **Available** again.
   - **Settled Overdue Rule:** Any active (unreturned) loan whose `dueDate` is strictly before today (`dueDate < todayLocalYYYYMMDD`) is **Overdue**.
6. **My Stuff Page:** Each user sees what they have **lent**, what they have **borrowed**, **incoming requests** (to approve/decline), **outgoing pending requests**, and clearly flagged **overdue** items.
7. **Multiple Users:** No real authentication required. A prominent **Switch User** control plus an **Add User** control lets judges act as different people (User A, User B, User C, etc.).

---

## 3. Judge's 10-Step Live Acceptance Test Script

Every design decision must guarantee **10/10** on this exact script:

| Step | Action | Expected Result | Marks Focus |
| :---: | :--- | :--- | :---: |
| 1 | As User A, add a new item named `"Test Calculator"` | Appears in the item list immediately | Add/Edit/Delete (4) |
| 2 | Search `"calc"` and filter by its category | Found when matching; hidden when filter does not match | Search/Filters (3) |
| 3 | Switch to User B and request it with a **future** return date | Request appears as **Pending** | Request → Approve (5) |
| 4 | Switch to User A and approve it | Item shows as **Lent out** | Request → Approve (5) |
| 5 | Switch to User C and try to request the same item | **Blocked, hidden, or marked unavailable** *(common failure point!)* | No Double-Booking (3) |
| 6 | Check User B's **My Stuff** | Item appears under **Borrowed** | My Stuff (2) |
| 7 | As User A, add a second item and lend it to User B with a **past** return date | Item is flagged **Overdue** and appears on **My Stuff for BOTH users** *(common failure point!)* | Overdue (4) |
| 8 | As User A, mark the first item **Returned** | Becomes **Available** again and leaves User B's borrowed list | Return Flow (2) |
| 9 | Edit and then delete an item | Changes save, and deleted item stays gone after refresh *(common failure point!)* | Add/Edit/Delete (4) |
| 10 | Refresh the page | All data persists via `localStorage` | Persistence (2) |

*(Also support easy direct lending/requesting with past dates so Step 7 takes minimal clicks whether User A initiates or approves User B's past-date request.)*

---

## 4. Stretch Goals (High-Impact Creativity — Build After Core Gate Passes)

- **Due-Soon Reminders:** Banner/badges for active loans due today or within the next 2 days.
- **Borrower Trust Score:** Computed score (e.g., on-time returns vs. late/overdue returns) shown on user cards/requests.
- **Item Photos:** Optional photo upload/URL (if uploaded via file input, resize/compress to small thumbnail before storing in `localStorage` to avoid the 5MB `QuotaExceededError`).
- **Waitlist:** Separate action allowing users to join a waitlist on items that are currently `lent` or `overdue`.
- **Dashboard Analytics:** "Most Borrowed" items, "Most Overdue" items/users, active loans count, overdue count.
- **Copy Handoff Summary:** One-click button on an active/approved loan to copy a neat WhatsApp/chat handoff message (Item name, Owner, Borrower, Due date, Status).

---

## 5. Architecture Constitution: Single Data Store & Lending Rules

### 5.1 Core Principles (Non-Negotiable)
1. **Single Source of Truth:** One shared store backed by `localStorage` (single versioned key, e.g. `borrowboard_v1`). Both Browse and My Stuff/Dashboard read and mutate **only** through store functions.
2. **ID-Based Relations:** Every entity has a unique ID (`crypto.randomUUID()` or deterministic helper). Names are strictly for display; records link via `ownerId`, `borrowerId`, `itemId`, `requestId`, `loanId`.
3. **Computed Status (Never Drift):** Never rely on a stale stored string for overdue status. Always derive display status from active loans + local date via a single helper `getItemStatus(itemId)`.
4. **Local Timezone Date Comparison:** Store and compare dates as local `YYYY-MM-DD` strings (never raw `new Date("YYYY-MM-DD")` UTC comparisons that shift by timezone).
5. **Defensive Persistence:** Guard `localStorage` reads/writes with `try/catch`; handle missing/corrupted JSON gracefully; provide a small "Reset Demo Data" button (hidden/subtle in header or footer) for testing without breaking judge data.

### 5.2 Shared Data Schema (TypeScript / JS Reference)

```ts
export type Category = 'Electronics' | 'Books' | 'Lab Gear' | 'Stationery' | 'Sports' | 'Other';
export type RequestStatus = 'pending' | 'approved' | 'declined';
export type ComputedItemStatus = 'available' | 'pending' | 'lent' | 'overdue';

export interface User {
  id: string;
  name: string;
  campusTag?: string; // e.g., "CS-26"
}

export interface Item {
  id: string;
  name: string;
  category: Category;
  ownerId: string;
  description?: string;
  photoDataUrl?: string; // compressed thumbnail or URL (keep small for localStorage!)
  createdAt: string;
}

export interface BorrowRequest {
  id: string;
  itemId: string;
  borrowerId: string;
  dueDate: string; // YYYY-MM-DD (past dates MUST be allowed!)
  note?: string;
  status: RequestStatus;
  createdAt: string;
}

export interface Loan {
  id: string;
  itemId: string;
  requestId?: string;
  ownerId: string;
  borrowerId: string;
  dueDate: string; // YYYY-MM-DD
  lentAt: string;
  returnedAt?: string; // undefined = active loan
}

export interface WaitlistEntry {
  id: string;
  itemId: string;
  userId: string;
  createdAt: string;
}

export interface AppState {
  currentUserId: string;
  users: User[];
  items: Item[];
  requests: BorrowRequest[];
  loans: Loan[];
  waitlist: WaitlistEntry[];
}
```

### 5.3 Single Lending Rule
- A borrow request always starts with `status: 'pending'`.
- **Approving a request** (`approveRequest(requestId)`):
  - Reject/block if the item already has an active loan (`returnedAt == null`).
  - Set the request to `approved`.
  - Create **one active `Loan`** (`returnedAt: undefined`).
  - Auto-decline any other `pending` requests for the same `itemId` so no stale requests block or confuse the owner.
  - Block all new borrow requests on that item while an active loan exists.
- **Waitlist** (`joinWaitlist` / `leaveWaitlist`): Completely separate action available only when an item is `lent` or `overdue` (and not already owned by the current user).
- **Overdue Calculation** (`isOverdue(dueDate)`):
  - Compare `dueDate < getTodayLocalYYYYMMDD()`.
  - If an item has an active loan and `isOverdue(loan.dueDate)` is `true`, `getItemStatus(itemId)` returns **`'overdue'`**.
- **Returning an Item** (`markReturned(loanId)`):
  - Set `loan.returnedAt = nowISO`.
  - Item immediately returns to `'available'` (or `'pending'` if a new request is created later) and leaves the borrower's active borrowed list.
  - *(Keep returned loan history so Trust Score and Dashboard "Most Borrowed" remain accurate!)*
- **Deleting an Item** (`deleteItem(itemId)`):
  - Cleanly cascade-remove or close linked pending requests, waitlist entries, and warn/close active loans so My Stuff and Dashboard never crash on a missing `itemId`.

### 5.4 Store Function Contract (Shared API)
Both partners build against these exact function names locked in the base commit:

- **Users:** `switchUser(userId)`, `addUser(name, campusTag?)`
- **Items:** `addItem(data)`, `editItem(itemId, updates)`, `deleteItem(itemId)`
- **Requests & Lending:** `createRequest(itemId, borrowerId, dueDate, note?)`, `approveRequest(requestId)`, `declineRequest(requestId)`, `markReturned(loanId)`, `directLend(itemId, borrowerId, dueDate)` *(optional helper for fast Step 7 testing)*
- **Waitlist:** `joinWaitlist(itemId, userId)`, `leaveWaitlist(itemId, userId)`
- **Selectors / Computed Helpers:**
  - `getTodayLocalYYYYMMDD()`
  - `isOverdue(dueDate)`
  - `isDueSoon(dueDate, days = 2)`
  - `getActiveLoanForItem(itemId)`
  - `getItemStatus(itemId): ComputedItemStatus`
  - `getTrustScore(userId)`
  - `getDashboardStats()`

---

## 6. Team Ownership, File Boundaries & Git Workflow

### 6.1 Clear Ownership Split

| Area | **Part A — Okasha** | **Part B — Anas (with Claude)** |
| :--- | :--- | :--- |
| **Core Layout & Users** | App layout, top navigation, **Switch User**, **Add User** | Consumes `currentUserId` & `users` from shared store |
| **Primary Screens** | **Browse** page: item cards, search by name, category filter, "Available now" filter | **My Stuff** page: incoming requests, outgoing pending requests, borrowed items, lent items, overdue section |
| **Forms & Actions** | List / Edit / Delete item forms, optional photo upload, Borrow Request form (allowing past dates), Waitlist join/leave buttons | **Approve**, **Decline**, and **Mark Returned** buttons with clear feedback (toasts/status updates) |
| **Shared Store** | **Owns** shared store implementation, types, seed data, `localStorage` persistence & lending update functions | Connects My Stuff & Dashboard strictly to the store; ensures approval, return, and overdue states reflect accurately everywhere |
| **Stretch Features** | Item photo upload (compressed) + Waitlist button on lent items | **Due-soon reminders**, **Trust score** display, **Dashboard** ("Most Borrowed", "Most Overdue", stats), **Copy Handoff Summary** |

### 6.2 Suggested File Ownership Map
- **Shared (Locked in Base Commit — change only after both agree):**
  - `src/types/borrowboard.ts` (schema & types)
  - `src/routes` / navigation route constants (`/` Browse, `/my-stuff` My Stuff, `/dashboard` Dashboard)
  - `src/data/seed.ts` (sample users, items, 1 active loan, 1 overdue loan, 1 pending request)
- **Okasha owns:**
  - `src/store/*` (context/store, `localStorage` persistence, all mutators & selectors)
  - `src/components/Layout/*` (Navbar, Switch User, Add User)
  - `src/pages/BrowsePage.*` and `src/components/Browse/*` (ItemCard, Search/Filters, ItemFormModal, RequestModal, WaitlistButton)
- **Anas owns:**
  - `src/pages/MyStuffPage.*` and `src/components/MyStuff/*` (IncomingRequests, PendingRequests, BorrowedList, LentList, ActionButtons, CopyHandoffButton)
  - `src/pages/DashboardPage.*` and `src/components/Dashboard/*` (RemindersBanner, TrustScoreBadge, MostBorrowedCard, MostOverdueCard)

### 6.3 Merge Workflow (Low-Conflict Sequence)
1. **Base Commit on `main`:** Both agree on routes, sample users, exact field names, and store function signatures. Push a small base commit to `main`.
2. **Parallel Branching:**
   - Okasha works on `feat/store-and-browse`
   - Anas works on `feat/my-stuff-and-dashboard`
3. **Rule for Shared Changes:** Any edit to shared layout, field names, or store function signatures must be agreed on by both partners **before** changing.
4. **Merge Order:**
   1. **Okasha merges first** (`store` + `Browse` + `Layout`).
   2. **Anas pulls updated `main`** into his branch, verifies integration against real store functions, and runs the E2E check below.
   3. Once passing, **Anas merges** to `main`.

---

## 7. Early Integration Check ("Test Calculator" Gate)

Run this **as soon as request and approve buttons work** — **before** spending time on animations, dashboard polish, or photos:

1. From **Browse** (Okasha), list a new item: `"Test Calculator"`.
2. Switch to **User B** and submit a borrow request with a **future** return date.
3. Open **My Stuff** (Anas) as **User A** and click **Approve**.
4. Return to **Browse** as **User C** and confirm borrow request is **blocked / unavailable**.
5. As **User A**, click **Mark Returned** → refresh page → confirm item persists as **Available**.
6. Create a second active loan with a **past due date** → confirm **Overdue** badge appears in **My Stuff for BOTH owner and borrower** (and stays after refresh).

> Once this gate passes, safely proceed to stretch goals: photos, reminders, trust score, dashboard, copy handoff summary, and UI polish.

---

## 8. 3-Hour Execution Pacing & AI Use Log

- **0:05 – 0:25 (20 min):** Finalize base commit (types, store contract, routes, seed data, git branches).
- **0:25 – 1:55 (90 min):** Core loop end-to-end (Okasha: store + layout + Browse/CRUD/request; Anas: My Stuff + Approve/Decline/Return + Overdue). Run **Test Calculator** gate immediately when buttons connect.
- **1:55 – 2:30 (35 min):** Stretch goals & UI polish (empty states, responsive layout, reminders, trust score, dashboard, copy handoff summary, compressed photos/waitlist).
- **2:30 – 2:50 (20 min):** Run all 10 judge test steps in a **fresh browser window**, deploy to Vercel/Netlify, verify README has **≤3 run commands**, and rehearse the **2-minute demo** (showing an overdue item!).
- **AI Use Log (10 marks):** Keep a short `AI_NOTES.md` recording: (1) key prompts used, (2) what AI got right, (3) bugs/edge cases you caught and fixed (e.g., local date overdue comparison, double-booking block, `localStorage` photo size), and (4) why.

---

## 9. Instructions for Claude (Next Steps)

When generating the project artifacts from this specification:
1. **Constitution:** Encode the single store rule, ID-based relations, dynamic computed status (`getItemStatus`), local `YYYY-MM-DD` overdue logic, past-date permission, no double-booking, and zero hard-coding rules as non-negotiable constraints.
2. **Spec & Technical Plan:** Propose a minimal, fast-to-deploy frontend stack (e.g., React + Vite + Tailwind CSS, deployed on Vercel/Netlify with zero backend required and `localStorage` persistence).
3. **Split Task Lists:** Output tasks explicitly divided into:
   - **Base Commit Tasks** (done once together before branching)
   - **Part A — Okasha** (store, persistence, layout, Switch/Add User, Browse, CRUD, request form, waitlist, photo upload)
   - **Part B — Anas** (My Stuff, Approve/Decline/Return actions, overdue display, due-soon reminders, trust score, dashboard, copy handoff summary)
   - **Integration & QA Tasks** (the 10-step judge script, fresh browser check, deployment, 2-min demo script, AI Use notes)
4. Keep every task scoped strictly to its owner's file boundaries to prevent merge conflicts.
