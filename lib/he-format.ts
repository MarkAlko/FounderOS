/** Hebrew dates, relative time, currency, and compact numbers. */

const DATE = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Jerusalem',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

export function formatDateHe(value: string | Date | null | undefined): string {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value.length === 10 ? `${value}T12:00:00+02:00` : value);
  if (Number.isNaN(date.getTime())) return '';
  const parts = DATE.formatToParts(date);
  const day = parts.find((part) => part.type === 'day')?.value ?? '';
  const month = parts.find((part) => part.type === 'month')?.value ?? '';
  const year = parts.find((part) => part.type === 'year')?.value ?? '';
  return `${day}.${month}.${year}`;
}

export function formatRelativeHe(iso: string, now = new Date()): string {
  const at = Date.parse(iso);
  if (Number.isNaN(at)) return '';
  const diff = now.getTime() - at;
  const minutes = Math.round(diff / 60_000);
  if (Math.abs(minutes) < 1) return 'עכשיו';
  if (Math.abs(minutes) < 60) return minutes > 0 ? `לפני ${minutes} דקות` : `בעוד ${Math.abs(minutes)} דקות`;
  const hours = Math.round(minutes / 60);
  if (Math.abs(hours) < 24) return hours > 0 ? `לפני ${hours} שעות` : `בעוד ${Math.abs(hours)} שעות`;
  const days = Math.round(hours / 24);
  if (days === 1) return 'אתמול';
  if (days === -1) return 'מחר';
  if (days > 1) return `לפני ${days} ימים`;
  return `בעוד ${Math.abs(days)} ימים`;
}

export function formatMoneyHe(amount: number, currency = 'ILS'): string {
  if (!Number.isFinite(amount)) return 'אין סכום';
  return new Intl.NumberFormat('he-IL', { style: 'currency', currency, maximumFractionDigits: 0 }).format(amount);
}

export function formatCompactHe(amount: number): string {
  if (!Number.isFinite(amount)) return '—';
  const sign = amount < 0 ? '−' : '';
  const abs = Math.abs(amount);
  if (abs < 1000) return `${sign}${Math.round(abs).toLocaleString('he-IL')}`;
  if (abs < 1_000_000) {
    const n = abs / 1000;
    const shown = n >= 100 ? Math.round(n).toLocaleString('he-IL') : (Math.round(n * 10) / 10).toLocaleString('he-IL');
    return `${sign}${shown} א׳`;
  }
  const n = abs / 1_000_000;
  const shown = n >= 100 ? Math.round(n).toLocaleString('he-IL') : (Math.round(n * 10) / 10).toLocaleString('he-IL');
  return `${sign}${shown} מ׳`;
}

export function greetingHe(now = new Date()): string {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: 'numeric', hour12: false }).format(now),
  );
  if (hour < 5) return 'לילה טוב';
  if (hour < 12) return 'בוקר טוב';
  if (hour < 18) return 'צהריים טובים';
  return 'ערב טוב';
}
