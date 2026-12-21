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

/** Display a YYYY-MM-DD string without timezone shifts. */
export function formatDate(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  if (!y || !m || !d) return ymd;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}
