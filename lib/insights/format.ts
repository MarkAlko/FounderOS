/** Hebrew number and date wording for the insight sentences. */

export function formatInsightMoney(amount: number): string {
  if (!Number.isFinite(amount)) return 'אין סכום';
  const sign = amount < 0 ? '−' : '';
  const abs = Math.abs(amount);
  if (abs >= 1_000_000) {
    const n = abs / 1_000_000;
    const shown = (Math.round(n * 10) / 10).toLocaleString('he-IL');
    return `${sign}${shown} מיליון ₪`;
  }
  if (abs >= 1000) {
    const n = abs / 1000;
    const shown = n >= 100 ? Math.round(n).toLocaleString('he-IL') : (Math.round(n * 10) / 10).toLocaleString('he-IL');
    return `${sign}${shown} אלף ₪`;
  }
  return `${sign}${Math.round(abs).toLocaleString('he-IL')} ₪`;
}

export function formatInsightWhen(iso: string | null | undefined, now = new Date()): string {
  if (!iso) return 'אין תאריך';
  const at = Date.parse(iso.length === 10 ? `${iso}T12:00:00+02:00` : iso);
  if (Number.isNaN(at)) return 'אין תאריך';
  const days = Math.round((now.getTime() - at) / 86_400_000);
  if (days === 0) return 'היום';
  if (days === 1) return 'אתמול';
  if (days === -1) return 'מחר';
  if (days > 1) return `לפני ${days.toLocaleString('he-IL')} ימים`;
  return `בעוד ${Math.abs(days).toLocaleString('he-IL')} ימים`;
}

export function countHe(count: number, one: string, many: string): string {
  if (count === 1) return one;
  return `${count.toLocaleString('he-IL')} ${many}`;
}

export function trendArrow(current: number | null, previous: number | null): string | null {
  if (current == null || previous == null) return null;
  if (current > previous) return '↑';
  if (current < previous) return '↓';
  return '→';
}
