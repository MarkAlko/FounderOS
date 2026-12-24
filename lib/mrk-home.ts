import { computeAlerts, loadSnapshots } from '@/lib/health';
import { readCalendarSnapshot } from '@/lib/office-snapshots';
import { readMondaySnapshot } from '@/lib/monday-snapshot';
import { readFinanceSnapshot } from '@/lib/management-snapshots';
import { formatCompactHe, formatDateHe, greetingHe } from '@/lib/he-format';
import { jerusalemDay } from '@/lib/snapshot-copy';
import { redactPii } from '@/lib/pii';
import { CASHFLOW } from '@/lib/metrics/definitions';

function clean(value: string): string {
  return redactPii(value).slice(0, 120);
}

function openQuote(status: string): boolean {
  return !/won|נסגר|הומר|שולם|lost|הפסד|נדחה|לא רלוונטי/i.test(status);
}

function daysBetween(asOf: string, today: string): number {
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${today}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 999;
  return Math.round((b - a) / 86_400_000);
}

export function mrkHomeModel(now = new Date()) {
  const monday = readMondaySnapshot();
  const finance = readFinanceSnapshot();
  const calendar = readCalendarSnapshot();
  const today = jerusalemDay(now);
  const alerts = computeAlerts(loadSnapshots(), now);

  const fresh = (finance?.bankBalances?.accounts ?? []).filter(
    (account) => account.currency === 'ILS' && daysBetween(account.asOf, today) <= CASHFLOW.freshAccountDays,
  );
  const cash = fresh.length ? fresh.reduce((sum, account) => sum + account.balance, 0) : null;

  const receivables = finance?.receivables;
  const collectCount = receivables?.summary.openCount ?? null;
  const collectAmount =
    receivables && receivables.summary.openWithAmount > 0 ? receivables.summary.openAmountTotal : null;

  const quotes = (monday?.quotes ?? []).filter((quote) => openQuote(quote.status));
  const quoteValue = quotes.reduce((sum, quote) => sum + (Number.isFinite(quote.amount) ? quote.amount : 0), 0);

  const projects = finance?.projectCosts?.projects ?? [];
  const projectCount = projects.length
    ? projects.length
    : new Set((monday?.tasks ?? []).filter((task) => !/done|הושלם|סגור|closed|בוצע/i.test(task.status)).map((task) => task.board).filter(Boolean)).size;

  const meetings = (calendar?.events ?? [])
    .filter((event) => jerusalemDay(new Date(event.start)) === today)
    .slice(0, 5)
    .map((event) => ({ title: clean(event.title), when: event.start }));

  const waiting = alerts.slice(0, 5).map((alert) => ({
    title: alert.name,
    reason: alert.reason,
    href: '/alerts',
  }));

  return {
    greeting: greetingHe(now),
    date: formatDateHe(now),
    cash: cash == null ? null : formatCompactHe(cash),
    cashMissing: cash == null,
    collect:
      collectAmount != null
        ? formatCompactHe(collectAmount)
        : collectCount != null
          ? `${collectCount.toLocaleString('he-IL')} בקשות`
          : null,
    collectMissing: collectCount == null,
    quotes: monday ? formatCompactHe(quoteValue) : null,
    quotesMissing: !monday,
    projects: monday || projects.length ? projectCount.toLocaleString('he-IL') : null,
    projectsMissing: !monday && projects.length === 0,
    waiting,
    meetings,
    attention: alerts.slice(0, 3).map((alert) => ({ title: alert.name, reason: alert.reason, href: '/alerts' })),
  };
}
