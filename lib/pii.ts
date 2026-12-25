/** Strip phones, emails, and nine-digit id numbers from any string that reaches the UI or the briefing. */

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE = /(?:\+972|0)(?:[-\s]?\d){8,9}/g;
const ID = /\b\d{9}\b/g;
const IBAN = /\bIL\d{2}[A-Z0-9]{19}\b/gi;
/** רצף ספרות ארוך, גם בלי 0 בהתחלה. סכומים במסך אינם עוברים כאן. */
const LONG_DIGITS = /\d[\d\s-]{7,}\d/g;

export function redactPii(value: string): string {
  return value
    .replace(EMAIL, 'כתובת מוסתרת')
    .replace(PHONE, 'מספר מוסתר')
    .replace(IBAN, 'חשבון מוסתר')
    .replace(ID, 'מספר מוסתר')
    .replace(LONG_DIGITS, 'מספר מוסתר');
}

/** שם לתצוגה. רצף ספרות בלי מילים מוסתר, כדי שלא יופיע טלפון או מזהה. */
export function displayName(value: string | null | undefined, fallback = 'פריט בלי שם'): string {
  const raw = (value ?? '').trim();
  if (/\[phone removed\]|\[email removed\]|\[id removed\]/i.test(raw)) return fallback;
  const cleaned = redactPii(raw).trim();
  if (!cleaned || /^[\d\s\-]+$/.test(cleaned) || cleaned === 'מספר מוסתר' || /\d{5,}/.test(cleaned)) return fallback;
  return cleaned.slice(0, 120);
}

/** True when a stored string still carries a phone, email, id number, or IBAN. */
export function textHasPii(value: string): boolean {
  EMAIL.lastIndex = 0;
  PHONE.lastIndex = 0;
  ID.lastIndex = 0;
  IBAN.lastIndex = 0;
  return EMAIL.test(value) || PHONE.test(value) || ID.test(value) || IBAN.test(value);
}
