// Calendar dates are kept as YYYY-MM-DD strings so they sort and compare lexically.

const pad = (n: number) => String(n).padStart(2, "0");

export function isoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const todayISO = (): string => isoDate(new Date());

export function isValidISODate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

function parseISO(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function monthRange(today: string) {
  const t = parseISO(today);
  const start = new Date(t.getFullYear(), t.getMonth(), 1);
  const end = new Date(t.getFullYear(), t.getMonth() + 1, 0);
  return {
    start: isoDate(start),
    end: isoDate(end),
    label: start.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
  };
}

/** Week runs Monday to Sunday. */
export function weekRange(today: string) {
  const t = parseISO(today);
  const offset = (t.getDay() + 6) % 7;
  const start = new Date(t.getFullYear(), t.getMonth(), t.getDate() - offset);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  const short = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return { start: isoDate(start), end: isoDate(end), label: `${short(start)} – ${short(end)}` };
}

export function formatDate(iso: string): string {
  return parseISO(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
