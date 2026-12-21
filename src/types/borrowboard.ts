// SHARED BASE FILE — schema from borrowboard_spec.md §5.2. Change only by agreement.

export type Category = 'Electronics' | 'Books' | 'Lab Gear' | 'Stationery' | 'Sports' | 'Other';
export type RequestStatus = 'pending' | 'approved' | 'declined';
export type ComputedItemStatus = 'available' | 'pending' | 'lent' | 'overdue';

export const CATEGORIES: Category[] = ['Electronics', 'Books', 'Lab Gear', 'Stationery', 'Sports', 'Other'];

export interface User {
  id: string;
  name: string;
  campusTag?: string;
}

export interface Item {
  id: string;
  name: string;
  category: Category;
  ownerId: string;
  description?: string;
  photoDataUrl?: string;
  createdAt: string;
}

export interface BorrowRequest {
  id: string;
  itemId: string;
  borrowerId: string;
  dueDate: string; // YYYY-MM-DD, past dates allowed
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

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export interface TrustScore {
  score: number | null; // 0–100, null = no history
  onTime: number;
  late: number;
}

export interface DashboardStats {
  totalItems: number;
  availableCount: number;
  activeLoans: number;
  overdueCount: number;
  pendingRequests: number;
  mostBorrowed: { itemId: string; count: number }[];
  mostOverdue: { userId: string; count: number }[];
}

// Lower-case alias used by the Part A store.
export const categories = CATEGORIES;
