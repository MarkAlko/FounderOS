import { readBotsSnapshot } from '@/lib/bots-snapshot';
import { HEALTH_THRESHOLDS } from '@/lib/health-thresholds';
import { countHe, formatInsightMoney, formatInsightWhen } from '@/lib/insights/format';
import { readFinanceSnapshot, readSumitSnapshot, readTimelessSnapshot, readWhatsappSnapshot } from '@/lib/management-snapshots';
import { cashflowForecast, cashPosition } from '@/lib/money-screens';
import { readMondaySnapshot } from '@/lib/monday-snapshot';
import { readCalendarSnapshot } from '@/lib/office-snapshots';
import { quotesFollowUp } from '@/lib/quote-followup';
import { projectsView } from '@/lib/sales-projects';
import { jerusalemDay } from '@/lib/snapshot-copy';

export type InsightSentence = { text: string; href: string };

function daysSince(iso: string, now: Date): number {
  const at = Date.parse(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(at)) return 0;
  return Math.max(0, Math.floor((now.getTime() - at) / 86_400_000));
}

export function quotesInsight(now = new Date()): InsightSentence[] {
  const monday = readMondaySnapshot();
  const sumit = readSumitSnapshot();
  if (!monday && !sumit) return [{ text: 'אין עדיין הצעות בתמונות המצב, ולכן אין מה לסכם.', href: '/quotes' }];
  const view = quotesFollowUp(monday, sumit, now);
  const open = view.rows.filter((row) => row.stage === 'sent' || row.stage === 'followup' || row.stage === 'negotiation');
  const stale = open.filter((row) => row.daysSinceUpdate > HEALTH_THRESHOLDS.staleDays);
  const fresh = open.filter((row) => row.daysSinceUpdate <= HEALTH_THRESHOLDS.staleDays);
  const freshAmount = fresh.reduce((sum, row) => sum + (row.amount ?? 0), 0);
  const allAmount = open.reduce((sum, row) => sum + (row.amount ?? 0), 0);
  const month = open.filter((row) => row.daysSinceUpdate > 30).length;
  const sentences: InsightSentence[] = [
    {
      text: `יש ${fresh.length.toLocaleString('he-IL')} הצעות פתוחות שעודכנו לאחרונה${fresh.some((row) => row.amount != null) ? `, בשווי ${formatInsightMoney(freshAmount)}` : ''}. כולל הצעות ישנות: ${open.length.toLocaleString('he-IL')} הצעות${open.some((row) => row.amount != null) ? ` בשווי ${formatInsightMoney(allAmount)}` : ''}.`,
      href: '/quotes/follow-up',
    },
  ];
  if (month) {
    sentences.push({
      text: `${month.toLocaleString('he-IL')} מההצעות הפתוחות לא עודכנו יותר מחודש. ${stale.length.toLocaleString('he-IL')} מהן לא עודכנו יותר מ־60 יום, וכנראה דורשות סגירה במאנדיי.`,
      href: '/quotes/follow-up',
    });
  } else {
    sentences.push({ text: 'אין כרגע הצעה פתוחה שעברה חודש בלי עדכון.', href: '/quotes' });
  }
  if (view.needsFollowUp) {
    sentences.push({
      text: `${view.needsFollowUp.toLocaleString('he-IL')} הצעות דורשות מעקב, כי עברו 7 ימים בלי עדכון.`,
      href: '/quotes/follow-up',
    });
  }
  return sentences.slice(0, 3);
}

export function moneyInsight(now = new Date()): InsightSentence[] {
  const finance = readFinanceSnapshot();
  if (!finance) return [{ text: 'אין עדיין קובץ כסף, ולכן אין יתרה ואין תחזית.', href: '/cashflow' }];
  const today = jerusalemDay(now);
  const cash = cashPosition(finance.bankBalances, today);
  const forecast = cashflowForecast({
    bank: finance.bankBalances,
    receivables: finance.receivables,
    history: finance.paymentHistory,
    outflows: finance.outflows,
    today,
  });
  const horizon = forecast.weeks.filter((week) => week.start <= jerusalemDay(new Date(now.getTime() + 30 * 86_400_000)));
  const outflow = horizon.reduce((sum, week) => sum + week.outflow, 0);
  const inflow = horizon.reduce((sum, week) => sum + week.inflow, 0);
  const sentences: InsightSentence[] = [];
  if (cash.hasFresh) {
    sentences.push({
      text: `היתרה הזמינה היא כ־${formatInsightMoney(cash.opening)}. העדכון האחרון של חשבון עדכני היה ${formatInsightWhen(cash.asOf, now)}.`,
      href: '/cashflow',
    });
  } else {
    sentences.push({ text: 'אין יתרה עדכנית מהחשבונות. חשבון ישן מוצג ואינו נספר.', href: '/cashflow' });
  }
  sentences.push({
    text: `ב־30 הימים הקרובים צפויים לצאת ${formatInsightMoney(outflow)} ולהיכנס ${inflow ? formatInsightMoney(inflow) : 'סכום שעדיין לא ידוע, כי בבקשות הגבייה חסרים סכומים'}.`,
    href: '/cashflow',
  });
  const open = finance.receivables?.summary.openCount;
  if (open != null) {
    sentences.push({
      text: finance.receivables && finance.receivables.summary.openWithAmount === 0
        ? `יש ${open.toLocaleString('he-IL')} בקשות גבייה פתוחות, ובלי סכומים אי אפשר לדעת כמה כסף מחכה.`
        : `יש ${open.toLocaleString('he-IL')} בקשות גבייה פתוחות.`,
      href: '/collections',
    });
  }
  return sentences.slice(0, 3);
}

export function projectsInsight(now = new Date()): InsightSentence[] {
  const finance = readFinanceSnapshot();
  const view = projectsView({
    costs: finance?.projectCosts,
    monday: readMondaySnapshot(),
    timeless: readTimelessSnapshot(),
    whatsapp: readWhatsappSnapshot(),
  });
  if (!view.projects.length) return [{ text: 'אין עדיין רשימת פרויקטים בקובץ ההסכמים.', href: '/projects' }];
  const stuck = view.projects.filter((project) => /תקוע/.test(project.stage)).length;
  const value = view.projects.reduce((sum, project) => sum + (project.value ?? 0), 0);
  return [
    {
      text: `יש ${view.projects.length.toLocaleString('he-IL')} פרויקטים בלוח ההסכמים${value ? `, בשווי ${formatInsightMoney(value)}` : ''}.`,
      href: '/projects',
    },
    {
      text: stuck
        ? `${stuck.toLocaleString('he-IL')} פרויקטים מסומנים כתקועים, וכדאי לבדוק אותם קודם.`
        : 'אין פרויקט שמסומן כתקוע.',
      href: '/risk',
    },
  ];
}

export function teamInsight(now = new Date()): InsightSentence[] {
  const bots = readBotsSnapshot();
  const whatsapp = readWhatsappSnapshot();
  const timeless = readTimelessSnapshot();
  const sentences: InsightSentence[] = [];
  if (!bots) sentences.push({ text: 'אין עדיין תמונת בוטים.', href: '/bots' });
  else {
    const active = bots.bots.filter((bot) => bot.status === 'active').length;
    const idle = bots.bots.filter((bot) => bot.status === 'idle').length;
    sentences.push({
      text: `${active.toLocaleString('he-IL')} בוטים פעילים ו־${idle.toLocaleString('he-IL')} ממתינים. בוט ממתין אינו תקלה לבדו, אבל כדאי לראות אם הוא אמור לעבוד.`,
      href: '/bots',
    });
  }
  const openWa = (whatsapp?.items ?? []).filter((item) => item.status === 'open').length;
  if (whatsapp) {
    sentences.push({
      text: openWa
        ? `יש ${openWa.toLocaleString('he-IL')} פניות וואטסאפ פתוחות. המסך לא עונה עליהן, רק מראה אותן.`
        : 'אין פניות וואטסאפ פתוחות בחלון שנקלט.',
      href: '/whatsapp',
    });
  }
  if (timeless) {
    sentences.push({
      text: `נקלטו ${timeless.meetings.length.toLocaleString('he-IL')} סיכומי פגישות. העדכון האחרון של הקובץ היה ${formatInsightWhen(timeless.generatedAt, now)}.`,
      href: '/meetings',
    });
  }
  return sentences.slice(0, 3);
}

export function calendarInsight(now = new Date()): InsightSentence[] {
  const calendar = readCalendarSnapshot();
  if (!calendar) return [{ text: 'אין עדיין תמונת יומן.', href: '/calendar' }];
  const today = jerusalemDay(now);
  const count = calendar.events.filter((event) => jerusalemDay(new Date(event.start)) === today).length;
  return [{
    text: count ? `היום יש ${countHe(count, 'פגישה אחת', 'פגישות')} ביומן.` : 'אין פגישות ביומן להיום.',
    href: '/calendar',
  }];
}

export function homeInsights(now = new Date()): InsightSentence[] {
  return [
    ...moneyInsight(now).slice(0, 2),
    ...quotesInsight(now).slice(0, 2),
    ...projectsInsight(now).slice(0, 1),
    ...teamInsight(now).slice(0, 1),
    ...calendarInsight(now).slice(0, 1),
  ].slice(0, 7);
}
