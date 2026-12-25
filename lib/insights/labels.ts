/** Plain Hebrew labels for statuses that arrive in English or as internal codes. */

const RULES: { match: RegExp; label: string }[] = [
  { match: /follow\s*up/i, label: 'במעקב' },
  { match: /working on it/i, label: 'בעבודה' },
  { match: /^stuck$/i, label: 'תקוע' },
  { match: /^done$/i, label: 'הושלם' },
  { match: /^active$/i, label: 'פעיל' },
  { match: /^idle$/i, label: 'ממתין' },
  { match: /^open$/i, label: 'פתוח' },
  { match: /^closed$/i, label: 'סגור' },
  { match: /^draft$/i, label: 'טיוטה' },
  { match: /^sent$/i, label: 'נשלחה' },
  { match: /^approved$/i, label: 'אושרה' },
  { match: /יש להכין הצעה/, label: 'צריך להכין הצעה' },
  { match: /נשלחה הצעה|נשלחו הצעות/, label: 'נשלחה' },
  { match: /ממתין להחלטת לקוח/, label: 'ממתין להחלטת הלקוח' },
  { match: /בטיפול/, label: 'בטיפול' },
];

export function hebrewStatus(status: string | null | undefined): string {
  const value = (status ?? '').trim();
  if (!value) return 'בלי סטטוס';
  return RULES.find((rule) => rule.match.test(value))?.label ?? value;
}
