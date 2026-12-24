/** Strip phones, emails, and nine-digit id numbers from any string that reaches the UI or the briefing. */

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE = /(?:\+972|0)(?:[-\s]?\d){8,9}/g;
const ID = /\b\d{9}\b/g;
const IBAN = /\bIL\d{2}[A-Z0-9]{19}\b/gi;

export function redactPii(value: string): string {
  return value
    .replace(EMAIL, 'כתובת מוסתרת')
    .replace(PHONE, 'מספר מוסתר')
    .replace(IBAN, 'חשבון מוסתר')
    .replace(ID, 'מספר מוסתר');
}

/** True when a stored string still carries a phone, email, id number, or IBAN. */
export function textHasPii(value: string): boolean {
  EMAIL.lastIndex = 0;
  PHONE.lastIndex = 0;
  ID.lastIndex = 0;
  IBAN.lastIndex = 0;
  return EMAIL.test(value) || PHONE.test(value) || ID.test(value) || IBAN.test(value);
}
