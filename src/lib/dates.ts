// SHARED BASE FILE — local-date helpers. Never use new Date('YYYY-MM-DD') (parses as UTC).

const pad = (n: number) => String(n).padStart(2, '0');

export function toLocalYYYYMMDD(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function getTodayLocalYYYYMMDD(): string {
  return toLocalYYYYMMDD(new Date());
}

/** Today's local date shifted by n days (n may be negative). */
export function addDaysLocal(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return toLocalYYYYMMDD(d);
}

/** Strict rule: overdue when dueDate is before today (local). Due today is not overdue. */
export function isOverdue(dueDate: string): boolean {
  return dueDate < getTodayLocalYYYYMMDD();
}

/** Due today up to `days` days ahead (inclusive). */
export function isDueSoon(dueDate: string, days = 2): boolean {
  const today = getTodayLocalYYYYMMDD();
  return dueDate >= today && dueDate <= addDaysLocal(days);
}

/** Whole days from today (local) to dueDate. Negative = past. */
export function daysFromToday(dueDate: string): number {
  const [y, m, d] = dueDate.split('-').map(Number);
  const [ty, tm, td] = getTodayLocalYYYYMMDD().split('-').map(Number);
  if (!y || !m || !d) return 0;
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86400000);
}

/** "Due today", "Due tomorrow", "Due in 4 days", "1 day overdue", "3 days overdue". */
export function relativeDue(dueDate: string): string {
  const n = daysFromToday(dueDate);
  if (n === 0) return 'Due today';
  if (n === 1) return 'Due tomorrow';
  if (n > 1) return `Due in ${n} days`;
  return `${-n} ${n === -1 ? 'day' : 'days'} overdue`;
}

/** Display a YYYY-MM-DD string without timezone shifts. */
export function formatDate(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
