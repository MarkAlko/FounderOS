/** Strip phones, emails, and nine-digit id numbers from any string that reaches the UI or the briefing. */

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE = /(?:\+972|0)(?:[-\s]?\d){8,9}/g;
const ID = /\b\d{9}\b/g;

export function redactPii(value: string): string {
  return value.replace(EMAIL, 'כתובת מוסתרת').replace(PHONE, 'מספר מוסתר').replace(ID, 'מספר מוסתר');
}
