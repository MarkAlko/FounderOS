import { CASHFLOW, PROFIT } from '@/lib/metrics/definitions';
import type { BankBalances, Outflows, PaymentHistory, ProjectCosts, Receivables, SumitSnapshot } from '@/lib/management-snapshots';
import { formatCompactHe, formatDateHe, formatMoneyHe } from '@/lib/he-format';
import { jerusalemDay } from '@/lib/snapshot-copy';
import { redactPii } from '@/lib/pii';

const DAY = 86_400_000;

function clean(value: string | null | undefined): string {
  return redactPii(value ?? '').slice(0, 120);
}

function dayMs(day: string): number {
  return Date.parse(`${day}T12:00:00Z`);
}

export function shiftDay(day: string, by: number): string {
  return new Date(dayMs(day) + by * DAY).toISOString().slice(0, 10);
}

export function skipSaturday(day: string): string {
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jerusalem', weekday: 'short' }).format(new Date(`${day}T12:00:00+02:00`));
  return weekday === 'Sat' ? shiftDay(day, 1) : day;
}

function daysBetween(from: string, to: string): number {
  return Math.round((dayMs(to) - dayMs(from)) / DAY);
}

export function cashPosition(bank: BankBalances | undefined, today: string) {
  const accounts = (bank?.accounts ?? []).map((account) => {
    const age = daysBetween(account.asOf, today);
    const fresh = age >= 0 && age <= CASHFLOW.freshAccountDays;
    return { ...account, accountLabel: clean(account.accountLabel), fresh, age };
  });
  const freshIls = accounts.filter((account) => account.fresh && account.currency === 'ILS');
  const opening = freshIls.reduce((sum, account) => sum + account.balance, 0);
  const totals: Record<string, number> = {};
  for (const account of accounts) totals[account.currency] = (totals[account.currency] ?? 0) + account.balance;
  return {
    accounts,
    opening,
    hasFresh: freshIls.length > 0,
    stale: accounts.filter((account) => !account.fresh),
    totals,
    asOf: freshIls.map((account) => account.asOf).sort().at(-1) ?? null,
  };
}

export function payrollMonthly(outflows: Outflows | undefined): number {
  const paid = (outflows?.items ?? []).filter((item) => item.category === 'payroll' && item.status === 'paid' && item.amount != null);
  if (paid.length === 0) return 0;
  return paid.reduce((sum, item) => sum + (item.amount ?? 0), 0) / paid.length;
}

export type CashWeek = {
  index: number;
  start: string;
  end: string;
  inflow: number;
  outflow: number;
  close: number;
  flag: string | null;
};

export function cashflowForecast(input: {
  bank?: BankBalances;
  receivables?: Receivables;
  history?: PaymentHistory;
  outflows?: Outflows;
  sumit?: SumitSnapshot | null;
  today: string;
  includePast?: boolean;
  scenario?: boolean;
  lagDays?: number;
}) {
  const lag = input.lagDays ?? CASHFLOW.assumedDueLagDays;
  const cash = cashPosition(input.bank, input.today);
  const planned = (input.outflows?.items ?? []).filter((item) => item.status === 'planned');
  const past = planned.filter((item) => !item.date || daysBetween(item.date, input.today) > CASHFLOW.recentRegistrationDays);
  const recent = planned.filter((item) => item.date && daysBetween(item.date, input.today) <= CASHFLOW.recentRegistrationDays && daysBetween(item.date, input.today) >= 0);
  const pastTotal = past.reduce((sum, item) => sum + (item.amount ?? 0), 0);
  const payroll = payrollMonthly(input.outflows);
  const avg = input.history?.overall.avgDaysToPay ?? 30;

  const weeks: CashWeek[] = [];
  let balance = cash.opening;
  for (let i = 0; i < CASHFLOW.weeks; i++) {
    const start = shiftDay(input.today, i * 7);
    const end = shiftDay(start, 6);
    let outflow = 0;
    let inflow = 0;
    for (const item of recent) {
      if (item.amount == null || !item.date) continue;
      const due = skipSaturday(shiftDay(item.date, lag));
      if (due >= start && due <= end) outflow += item.amount;
    }
    if (input.includePast && i === 0) outflow += pastTotal;
    if (payroll > 0) {
      const payDay = skipSaturday(`${start.slice(0, 8)}01`);
      if (payDay >= start && payDay <= end) outflow += payroll;
      else if (i === 0 && payDay < start) {
        const next = skipSaturday(shiftDay(`${start.slice(0, 8)}01`, 32).slice(0, 8) + '01');
        if (next >= start && next <= end) outflow += payroll;
      }
    }
    for (const item of input.receivables?.items ?? []) {
      if (item.amount == null || !item.issueDate) continue;
      const client = input.history?.clients.find((row) => row.client && item.client && row.client === item.client);
      const wait = Math.round(client?.avgDaysToPay ?? avg);
      const due = skipSaturday(shiftDay(item.issueDate, wait));
      if (due >= start && due <= end) inflow += item.amount;
    }
    if (input.scenario) {
      for (const quote of input.sumit?.quotes ?? []) {
        if (quote.status !== 'approved' || quote.amountBeforeVat == null) continue;
        const due = skipSaturday(shiftDay(quote.date, Math.round(avg)));
        if (due >= start && due <= end) inflow += quote.amountBeforeVat;
      }
    }
    balance = balance + inflow - outflow;
    const flag = balance < CASHFLOW.lowBalanceIls ? 'היתרה יורדת מתחת לסף' : null;
    weeks.push({ index: i + 1, start, end, inflow, outflow, close: balance, flag });
  }

  return {
    cash,
    weeks,
    past: { count: past.length, total: pastTotal, items: past.map((item) => ({ name: clean(item.name), amount: item.amount, date: item.date })) },
    recentCount: recent.length,
    payroll,
    lag,
    assumptions: [
      'יתרת הפתיחה סופרת רק חשבונות בשקלים שעודכנו ב־7 הימים האחרונים.',
      'תאריך של תשלום מתוכנן הוא תאריך הרישום, לא מועד התשלום.',
      `פריט שנרשם ב־${CASHFLOW.recentRegistrationDays} הימים האחרונים נפרס בפיגור של ${lag} יום.`,
      'תשלומים פתוחים מהעבר לא נגרעים בשבוע הראשון, אלא אם מדליקים את המתג.',
      'משכורות נכנסות כממוצע חודשי של החודשים ששולמו.',
      'תקבול צפוי לפי תאריך ההפקה ועוד ממוצע ימי התשלום של הלקוח.',
      'אין תזמון ביום שבת. תאריך שנופל בשבת עובר ליום ראשון.',
      'אין יתרות של בנקים ישראליים בנתונים של היום.',
    ],
  };
}

export function collectionsView(receivables: Receivables | undefined, history: PaymentHistory | undefined, today: string) {
  const items = (receivables?.items ?? []).map((item) => {
    const age = item.daysSinceIssue ?? (item.issueDate ? daysBetween(item.issueDate, today) : null);
    const clientPay = history?.clients.find((row) => row.client && item.client && row.client === item.client);
    const wait = clientPay?.avgDaysToPay ?? history?.overall.avgDaysToPay ?? null;
    const expected = item.issueDate && wait != null ? skipSaturday(shiftDay(item.issueDate, Math.round(wait))) : null;
    return {
      id: item.id,
      client: clean(item.client) || 'לקוח בלי שם',
      project: clean(item.project),
      amount: item.amount,
      age,
      expected,
      score: (age ?? 0) + (wait ?? 0),
    };
  });
  const buckets = [
    { label: '0–30', count: items.filter((item) => item.age != null && item.age <= 30).length },
    { label: '31–60', count: items.filter((item) => item.age != null && item.age >= 31 && item.age <= 60).length },
    { label: '61–90', count: items.filter((item) => item.age != null && item.age >= 61 && item.age <= 90).length },
    { label: '90+', count: items.filter((item) => item.age != null && item.age > 90).length },
  ];
  const missingAmounts = items.length > 0 && items.every((item) => item.amount == null);
  const ranked = [...items].sort((a, b) => b.score - a.score);
  const lost = (receivables?.lostItems ?? []).map((item) => ({
    id: item.id,
    client: clean(item.client) || 'לקוח בלי שם',
    project: clean(item.project),
    amount: item.amount,
  }));
  return { items, buckets, missingAmounts, ranked, lost, openCount: items.length };
}

export function reminderDraft(client: string, project: string): string {
  const who = client || 'שלום';
  const about = project ? ` בנוגע ל${project}` : '';
  return `${who}, רצינו להזכיר בעדינות את בקשת הגבייה${about}. נשמח לעדכון כשנוח לכם. תודה.`;
}

export function marginOf(quoted: number | null, expenses: number | null): number | null {
  if (quoted == null || expenses == null || quoted === 0) return null;
  return (quoted - expenses) / quoted;
}

export function profitFadePp(previous: number | null, current: number | null): number | null {
  if (previous == null || current == null) return null;
  return (previous - current) * 100;
}

export function changeOrderRate(quoted: number | null, changeOrders: number | null): number | null {
  if (quoted == null || changeOrders == null || quoted === 0) return null;
  return changeOrders / quoted;
}

export function profitabilityView(costs: ProjectCosts | undefined, previousMargins: Record<string, number> = {}) {
  const rows = (costs?.projects ?? []).map((project) => {
    const margin = marginOf(project.quotedAmount, project.recordedExpenses);
    const fade = profitFadePp(previousMargins[project.id] ?? null, margin);
    const changes = changeOrderRate(project.quotedAmount, project.openChangeOrders);
    return {
      id: project.id,
      name: clean(project.project || project.client) || 'פרויקט',
      stage: clean(project.stage),
      quoted: project.quotedAmount,
      expenses: project.recordedExpenses,
      margin,
      marginLabel: margin == null ? 'לא זמין' : `${Math.round(margin * 1000) / 10}%`,
      fade,
      fadeFlag: fade != null && fade > PROFIT.fadePp,
      changeRate: changes,
    };
  });
  const expensesMissing = rows.length === 0 || rows.every((row) => row.expenses == null);
  return { rows, expensesMissing };
}

export function moneyLabel(amount: number | null): string {
  if (amount == null) return 'אין סכום';
  return formatMoneyHe(amount);
}

export function compactOrMissing(amount: number | null): string {
  if (amount == null) return 'אין נתון';
  return formatCompactHe(amount);
}

export { formatDateHe };
