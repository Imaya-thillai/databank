const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatData(mb: number): string {
  const safe = Math.max(0, Math.round(mb));
  if (safe >= 1024) {
    const gb = safe / 1024;
    const rounded = Math.round(gb * 100) / 100;
    return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1).replace(/\.0$/, '')} GB`;
  }
  return `${safe} MB`;
}

export function formatGbNumber(mb: number): string {
  const gb = Math.max(0, mb) / 1024;
  if (gb === 0) return '0';
  if (gb >= 10) return '10';
  return gb.toFixed(1).replace(/\.0$/, '');
}

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toISO(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(iso: string, days: number): string {
  const dt = parseISO(iso);
  dt.setUTCDate(dt.getUTCDate() + days);
  return toISO(dt);
}

export function diffDaysISO(fromIso: string, toIso: string): number {
  const ms = parseISO(toIso).getTime() - parseISO(fromIso).getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

export function formatShortDate(iso: string): string {
  const dt = parseISO(iso);
  return `${String(dt.getUTCDate()).padStart(2, '0')} ${MONTHS[dt.getUTCMonth()]}`;
}

export function formatGroupDate(iso: string, todayIso: string): string {
  const dt = parseISO(iso);
  const label = `${dt.getUTCDate()} ${FULL_MONTHS[dt.getUTCMonth()]}`;
  if (iso === todayIso) return `Today, ${label}`;
  if (diffDaysISO(iso, todayIso) === 1) return `Yesterday, ${label}`;
  return label;
}

export function formatINR(value: number): string {
  return `₹${value.toFixed(value >= 100 ? 0 : 1)}`;
}

export function maskPhone(phone: string): string {
  const cleaned = phone.replace(/\s+/g, '');
  if (cleaned.length < 6) return phone;
  return `${cleaned.slice(0, 3)} ${cleaned.slice(3, 8)} ${cleaned.slice(8)}`;
}
