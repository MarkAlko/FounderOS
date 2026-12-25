/**
 * ספי מדדי הבריאות. קובץ אחד לכל המסכים ולנקודת התדריך.
 * ירוק = תקין, צהוב = לתשומת לב, אדום = דורש טיפול.
 */

export type HealthState = 'green' | 'yellow' | 'red';

export const HEALTH_THRESHOLDS = {
  /** שיעור המרה באחוזים. מתחת לצהוב זה אדום. בלי הצעות סגורות אין שיעור. */
  conversion: { green: 40, yellow: 20 },
  /** הצעות פתוחות. עד המספר הזה ירוק, עד האדום צהוב, מעליו אדום. */
  openQuotes: { green: 8, yellow: 15 },
  /** לידים חדשים ב־7 ימים. אפס זה צהוב: אין כניסה חדשה. */
  newLeads7: { green: 1 },
  /** משימות שעבר מועדן. אפס ירוק, עד הצהוב צהוב, מעליו אדום. */
  overdue: { green: 0, yellow: 3 },
  /** המשימות הפתוחות של בעלים אחד. מעל הצהוב צהוב, מעל האדום אדום. */
  ownerLoad: { green: 6, yellow: 12 },
  /** שרשורים שלא נקראו. */
  unread: { green: 5, yellow: 15 },
  /** פגישות השבוע. אפס ירוק: אין עומס. מעל הצהוב צהוב. */
  meetings: { green: 12, yellow: 20 },
  /** בוטים פעילים מתוך הסגל. אם אין אף פעיל ויש בוטים, אדום. */
  botsActive: { green: 1 },
  /** הצעה פתוחה בלי עדכון. 7 ימים = דורש מעקב, 21 ימים = בסיכון. */
  quoteFollowUp: { needsDays: 7, riskDays: 21 },
  /** הצעה או תשלום בלי עדכון יותר מזה עוברים ל"כנראה לא מעודכן". */
  staleDays: 60,
  /** ימי המתנה להתראה. */
  alerts: {
    quoteDays: 7,
    taskStaleDays: 14,
    leadDays: 3,
    emailDays: 2,
    botDays: 7,
    /** ליד נכנס להתראה רק אם העדכון האחרון בתוך החלון הזה. */
    leadActiveDays: 60,
    /** פריט ישן מזה עובר לקבוצה "ישנים – לניקוי". */
    cleanupDays: 90,
    /** כמה התראות מוצגות מכל סוג. הספירה הכוללת נשארת. */
    displayCapPerKind: 20,
  },
} as const;

/** ערך גבוה יותר גרוע. */
export function worseWhenHigh(value: number, greenMax: number, yellowMax: number): HealthState {
  if (value <= greenMax) return 'green';
  if (value <= yellowMax) return 'yellow';
  return 'red';
}

/** ערך נמוך יותר גרוע, למשל שיעור המרה. */
export function worseWhenLow(value: number, greenMin: number, yellowMin: number): HealthState {
  if (value >= greenMin) return 'green';
  if (value >= yellowMin) return 'yellow';
  return 'red';
}
