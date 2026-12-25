/**
 * הגדרות המדדים של מסכי הניהול.
 * שם, תווית בעברית, נוסחה, וספים. המסך "הגדרות מדדים" קורא רק מכאן.
 */

export type MetricThresholds = {
  green?: number;
  yellow?: number;
  red?: number;
  note: string;
};

export type MetricDefinition = {
  name: string;
  label: string;
  formula: string;
  thresholds: MetricThresholds;
};

export const CASHFLOW = {
  /** יתרה מתחת לאפס או מתחת לסף הזה מסומנת בשבוע. */
  lowBalanceIls: 0,
  /** חשבון נספר ביתרת הפתיחה רק אם תאריך העדכון בתוך הימים האלה. */
  freshAccountDays: 7,
  /** פריט מתוכנן שנרשם בתוך הימים האלה נפרס לפי פיגור משוער. */
  recentRegistrationDays: 14,
  /** פיגור משוער מתאריך הרישום ועד התשלום, בימים. */
  assumedDueLagDays: 30,
  weeks: 13,
} as const;

export const RISK_WEIGHTS = {
  slowPayer: 20,
  overdueTasks: 20,
  staleUpdate: 15,
  whatsappOpen: 15,
  stuckStage: 15,
  quoteAtStake: 15,
} as const;

export const PROFIT = {
  /** ירידת רווח מעל זה, בנקודות אחוז, מסומנת. */
  fadePp: 2,
} as const;

export const METRIC_DEFINITIONS: MetricDefinition[] = [
  {
    name: 'cashOnHand',
    label: 'מזומן בחשבונות ידועים',
    formula: 'סכום יתרות בשקלים של חשבונות שעודכנו ב־7 הימים האחרונים. חשבון ישן מוצג ולא נספר.',
    thresholds: { green: 1, yellow: 0, note: 'יתרה שלילית או אפס דורשת טיפול. חשבון ישן מסומן בצהוב.' },
  },
  {
    name: 'plannedOutflows30',
    label: 'תשלומים מתוכננים ל־30 יום',
    formula: 'פריטים שנרשמו ב־14 הימים האחרונים, עם פיגור משוער של 30 יום, ועוד הערכת משכורות חודשית. תשלומים פתוחים מהעבר לא נגרעים כברירת מחדל.',
    thresholds: { note: 'אין סף צבע. המספר מוצג מול המזומן.' },
  },
  {
    name: 'openQuotesValue',
    label: 'ערך הצעות פתוחות',
    formula: 'סכום הצעות מאנדיי שעדיין לא נסגרו ולא אבדו, ועוד הצעות ממערכת ההצעות בטיוטה או שנשלחו.',
    thresholds: { note: 'ירידה מול התקופה הקודמת מסומנת כשקיימת היסטוריה.' },
  },
  {
    name: 'quoteConversion',
    label: 'שיעור המרת הצעות',
    formula: 'הצעות שאושרו חלקי הצעות שנסגרו או אבדו, באחוזים.',
    thresholds: { green: 40, yellow: 20, note: 'מתחת ל־20 אחוז אדום. בלי הצעות סגורות אין שיעור.' },
  },
  {
    name: 'activeProjects',
    label: 'פרויקטים פעילים',
    formula: 'פרויקטים בלוח ההסכמים בשלבי ביצוע, תכנון, מסירה או תקיעה.',
    thresholds: { note: 'המספר לבדו אינו צבע. תקיעה נכנסת לציון הסיכון.' },
  },
  {
    name: 'overdueTasks',
    label: 'משימות באיחור',
    formula: 'משימות פתוחות שתאריך היעד שלהן עבר.',
    thresholds: { green: 0, yellow: 3, note: 'אפס ירוק, עד 3 צהוב, מעליו אדום.' },
  },
  {
    name: 'collectionsAging',
    label: 'גיל בקשות גבייה',
    formula: 'ימים מאז תאריך הרישום, בדליים 0–30, 31–60, 61–90 ו־90 ומעלה.',
    thresholds: { yellow: 60, red: 90, note: 'מעל 60 יום לתשומת לב, מעל 90 דורש טיפול.' },
  },
  {
    name: 'cashflowClose',
    label: 'יתרת סגירה שבועית',
    formula: 'יתרת פתיחה ועוד תקבולים צפויים פחות תשלומים של אותו שבוע, לאורך 13 שבועות.',
    thresholds: { red: 0, note: 'שבוע עם יתרה מתחת לאפס או מתחת לסף מסומן.' },
  },
  {
    name: 'margin',
    label: 'שולי רווח לפרויקט',
    formula: '(סכום ההצעה פחות הוצאות שנרשמו) חלקי סכום ההצעה.',
    thresholds: { note: 'בלי עמודת אתר בתשלומי ספקים השוליים הם לא זמין.' },
  },
  {
    name: 'profitFade',
    label: 'שחיקת רווח',
    formula: 'ירידת שולי הרווח מול המדידה הקודמת, בנקודות אחוז.',
    thresholds: { yellow: 2, note: 'ירידה מעל 2 נקודות אחוז מסומנת.' },
  },
  {
    name: 'changeOrderRate',
    label: 'שיעור שינויי הזמנה',
    formula: 'סכום שינויי הזמנה פתוחים חלקי סכום ההצעה.',
    thresholds: { yellow: 0.1, note: 'מעל 10 אחוז לתשומת לב, כשהנתון קיים.' },
  },
  {
    name: 'riskScore',
    label: 'ציון סיכון',
    formula: 'ציון 0–100 ממשקלות: משלם איטי, משימות באיחור, ימים בלי עדכון, פניות פתוחות, שלב תקוע, וסכום הצעה בסיכון.',
    thresholds: { green: 30, yellow: 60, note: 'עד 30 ירוק, עד 60 צהוב, מעליו אדום.' },
  },
];
