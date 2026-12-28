import { TIMEZONE } from './constants';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatMB(mb: number): string {
  const whole = Math.max(0, Math.round(mb));
  return `${whole.toLocaleString('en-IN')} MB`;
}

export function formatGB(mb: number): string {
  const gb = Math.max(0, mb) / 1024;
  return `${gb.toFixed(gb >= 10 || Number.isInteger(gb) ? 0 : 1)} GB`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function toISODate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, days: number): string {
  const d = parseISODate(iso);
  d.setUTCDate(d.getUTCDate() + days);
  return toISODate(d);
}

export function diffDays(fromIso: string, toIso: string): number {
  const ms = parseISODate(toIso).getTime() - parseISODate(fromIso).getTime();
  return Math.round(ms / 86_400_000);
}

/** Current calendar date in Asia/Kolkata (YYYY-MM-DD). */
export function getIstToday(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function formatShortDate(iso: string): string {
  const dt = parseISODate(iso);
  return `${String(dt.getUTCDate()).padStart(2, '0')} ${MONTHS[dt.getUTCMonth()]}`;
}

export function formatFullDate(iso: string): string {
  const dt = parseISODate(iso);
  return `${String(dt.getUTCDate()).padStart(2, '0')} ${MONTHS[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
}

/** Neutralize spreadsheet formula injection when exporting CSV. */
export function csvEscape(value: string | number): string {
  const raw = String(value);
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function buildStatementCsv(
  rows: Array<{ event_date: string; event_type: string; amount_mb: number; note: string }>,
): string {
  const header = ['Date', 'Type', 'Amount (MB)', 'Note'].join(',');
  const lines = rows.map((r) =>
    [csvEscape(r.event_date), csvEscape(r.event_type), csvEscape(r.amount_mb), csvEscape(r.note)].join(
      ',',
    ),
  );
  return [header, ...lines].join('\n');
}
