/**
 * Business health and stuck-item alerts, computed only from snapshot files.
 * Nothing here calls Monday, the mailbox, the calendar, or a bot.
 */
import type { BotsSnapshot } from '@/lib/bots-snapshot';
import { readBotsSnapshot } from '@/lib/bots-snapshot';
import type { MondaySnapshot } from '@/lib/monday-snapshot';
import { readMondaySnapshot } from '@/lib/monday-snapshot';
import type { CalendarSnapshot, InboxSnapshot } from '@/lib/office-snapshots';
import { readCalendarSnapshot, readInboxSnapshot } from '@/lib/office-snapshots';
import { readCampaignsSnapshot, readFinanceSnapshot, readSumitSnapshot, readTimelessSnapshot, readWhatsappSnapshot } from '@/lib/management-snapshots';
import { cashPosition } from '@/lib/money-screens';
import { riskScore } from '@/lib/sales-projects';
import { approvalQueue } from '@/lib/team-comms';
import { quotesFollowUp } from '@/lib/quote-followup';
import { HEALTH_THRESHOLDS, worseWhenHigh, worseWhenLow, type HealthState } from '@/lib/health-thresholds';
import { displayName } from '@/lib/pii';
import { homeInsights } from '@/lib/insights/summaries';
import { jerusalemDay } from '@/lib/snapshot-copy';

const DAY = 86_400_000;
const BANK = '7890955175';

export type SnapshotBundle = {
  monday: MondaySnapshot | null;
  bots: BotsSnapshot | null;
  calendar: CalendarSnapshot | null;
  inbox: InboxSnapshot | null;
  campaigns: ReturnType<typeof readCampaignsSnapshot>;
};

export type AlertSeverity = 'high' | 'medium' | 'low';

export type HealthAlert = {
  id: string;
  kind: 'quote' | 'quote-followup' | 'task-overdue' | 'task-stale' | 'lead' | 'email' | 'bot';
  severity: AlertSeverity;
  reason: string;
  name: string;
  days: number;
};

export type HealthReport = {
  generatedAt: string;
  missing: string[];
  quotes: { open: number; sent30: number; won: number; lost: number; conversion: number | null; state: HealthState | 'missing' };
  leads: { new7: number; new30: number; state: HealthState | 'missing' };
  execution: { activeProjects: number; byStatus: { status: string; count: number }[]; overdue: number; state: HealthState | 'missing' };
  finance: { boards: { name: string; byStatus: { status: string; count: number; total: number }[] }[]; state: HealthState | 'missing' };
  team: { owners: { owner: string; open: number }[]; state: HealthState | 'missing' };
  inbox: { unread: number; important: number; state: HealthState | 'missing' };
  calendar: { meetingsThisWeek: number; state: HealthState | 'missing' };
  bots: { active: number; idle: number; unknown: number; state: HealthState | 'missing' };
  campaigns: { leads: number; spend: number; state: HealthState | 'missing' };
  alerts: HealthAlert[];
};

export function loadSnapshots(): SnapshotBundle {
  return {
    monday: readMondaySnapshot(),
    bots: readBotsSnapshot(),
    calendar: readCalendarSnapshot(),
    inbox: readInboxSnapshot(),
    campaigns: readCampaignsSnapshot(),
  };
}

function daysSince(iso: string, now: Date): number {
  const at = Date.parse(iso);
  if (Number.isNaN(at)) return 0;
  return (now.getTime() - at) / DAY;
}

function done(status: string): boolean {
  return /done|הושלם|סגור|closed|בוצע/i.test(status);
}

function won(status: string): boolean {
  return /won|נסגר|הומר|שולם|הצלחה/i.test(status);
}

function lost(status: string): boolean {
  return /lost|הפסד|לא רלוונטי|נדחה/i.test(status);
}

function leadClosed(status: string): boolean {
  return /closed|lost|won|נסגר|סגור|הפסד|הומר|שולם|הצלחה|לא רלוונטי|נדחה/i.test(status);
}

function rankAlerts(alerts: HealthAlert[]): HealthAlert[] {
  const rank = { high: 0, medium: 1, low: 2 };
  return alerts.sort((a, b) => rank[a.severity] - rank[b.severity] || a.days - b.days || a.name.localeCompare(b.name, 'he'));
}

function important(labels: string[]): boolean {
  return labels.some((label) => /חשוב|important|urgent|דחוף|starred|מסומן/i.test(label));
}

function dueDay(raw: string): string | null {
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(raw.trim());
  return match ? match[1] : null;
}

function clean(value: string): string {
  return displayName(value, 'פריט בלי שם');
}

function shiftDay(day: string, by: number): string {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, date + by)).toISOString().slice(0, 10);
}

export function computeAlerts(bundle: SnapshotBundle, now: Date): HealthAlert[] {
  const rules = HEALTH_THRESHOLDS.alerts;
  return rankAlerts(collectAlerts(bundle, now).filter((alert) => alert.days <= rules.cleanupDays));
}

/** הפעמון סופר רק התראות מ־30 הימים האחרונים, בלי לידים ישנים. */
export function bellAlerts(bundle: SnapshotBundle, now: Date): HealthAlert[] {
  return computeAlerts(bundle, now).filter((alert) => alert.days <= 30 && (alert.kind !== 'lead' || alert.days <= 30));
}

export function bellLabel(count: number): string {
  return count > 99 ? '99+' : count.toLocaleString('he-IL');
}

/** פריטים ישנים מ־90 יום. לא נכנסים לרשימה הראשית. */
export function computeCleanupAlerts(bundle: SnapshotBundle, now: Date): HealthAlert[] {
  const rules = HEALTH_THRESHOLDS.alerts;
  const all = collectAlerts(bundle, now);
  return rankAlerts(all.filter((alert) => alert.days > rules.cleanupDays));
}

function collectAlerts(bundle: SnapshotBundle, now: Date): HealthAlert[] {
  const alerts: HealthAlert[] = [];
  const rules = HEALTH_THRESHOLDS.alerts;
  const today = jerusalemDay(now);

  for (const quote of bundle.monday?.quotes ?? []) {
    const days = daysSince(quote.updatedAt, now);
    if (days >= rules.quoteDays) {
      alerts.push({
        id: `quote:${quote.id}`,
        kind: 'quote',
        severity: days >= rules.quoteDays * 2 ? 'high' : 'medium',
        reason: `הצעה בלי עדכון ${Math.floor(days)} ימים`,
        name: clean(quote.client || quote.id),
        days: Math.floor(days),
      });
    }
  }

  for (const task of bundle.monday?.tasks ?? []) {
    if (done(task.status)) continue;
    const due = dueDay(task.dueDate);
    if (due && due < today) {
      const days = Math.max(1, Math.floor(daysSince(`${due}T00:00:00.000Z`, now)));
      alerts.push({
        id: `task-overdue:${task.id}`,
        kind: 'task-overdue',
        severity: 'high',
        reason: 'משימה שעבר מועדה',
        name: clean(task.name),
        days,
      });
    }
    const stale = daysSince(task.updatedAt, now);
    if (stale >= rules.taskStaleDays) {
      alerts.push({
        id: `task-stale:${task.id}`,
        kind: 'task-stale',
        severity: 'medium',
        reason: `פריט בלי עדכון ${Math.floor(stale)} ימים`,
        name: clean(task.name),
        days: Math.floor(stale),
      });
    }
  }

  for (const lead of bundle.monday?.leads ?? []) {
    if (leadClosed(lead.status)) continue;
    if (daysSince(lead.updatedAt, now) > rules.leadActiveDays) continue;
    const stamp = lead.statusChangedAt ?? lead.updatedAt;
    const days = daysSince(stamp, now);
    if (days >= rules.leadDays) {
      alerts.push({
        id: `lead:${lead.id}`,
        kind: 'lead',
        severity: days >= rules.leadDays * 2 ? 'high' : 'medium',
        reason: `ליד בלי שינוי סטטוס ${Math.floor(days)} ימים`,
        name: clean(lead.name),
        days: Math.floor(days),
      });
    }
  }

  for (const thread of bundle.inbox?.threads ?? []) {
    if (!thread.unread || !important(thread.labels)) continue;
    const days = daysSince(thread.receivedAt, now);
    if (days >= rules.emailDays) {
      alerts.push({
        id: `email:${thread.id}`,
        kind: 'email',
        severity: 'high',
        reason: `דואר חשוב בלי מענה ${Math.floor(days)} ימים`,
        name: clean(thread.subject || thread.fromName),
        days: Math.floor(days),
      });
    }
  }

  const follow = quotesFollowUp(bundle.monday, readSumitSnapshot(), now);
  for (const quote of follow.rows) {
    if (quote.urgency !== 'follow' && quote.urgency !== 'risk') continue;
    alerts.push({
      id: `quote-followup:${quote.id}`,
      kind: 'quote-followup',
      severity: quote.urgency === 'risk' ? 'high' : 'medium',
      reason: `${quote.urgencyLabel} · בלי עדכון ${quote.daysSinceUpdate} ימים`,
      name: quote.client,
      days: quote.daysSinceUpdate,
    });
  }

  for (const bot of bundle.bots?.bots ?? []) {
    if (bot.openItems.length === 0) continue;
    const stamp = bot.lastActiveAt;
    const days = stamp ? daysSince(stamp, now) : rules.botDays;
    if (!stamp || days >= rules.botDays) {
      alerts.push({
        id: `bot:${bot.id}`,
        kind: 'bot',
        severity: 'medium',
        reason: `בוט עם פריטים פתוחים בלי פעילות ${Math.floor(days)} ימים`,
        name: clean(bot.name),
        days: Math.floor(days),
      });
    }
  }

  return alerts;
}

export function capAlertsByKind(alerts: HealthAlert[], cap = HEALTH_THRESHOLDS.alerts.displayCapPerKind): {
  shown: HealthAlert[];
  totals: Record<string, number>;
} {
  const totals: Record<string, number> = {};
  const shown: HealthAlert[] = [];
  const used: Record<string, number> = {};
  for (const alert of alerts) {
    totals[alert.kind] = (totals[alert.kind] ?? 0) + 1;
    const n = used[alert.kind] ?? 0;
    if (n < cap) {
      shown.push(alert);
      used[alert.kind] = n + 1;
    }
  }
  return { shown, totals };
}

export function computeHealth(bundle: SnapshotBundle, now: Date): HealthReport {
  const missing: string[] = [];
  if (!bundle.monday) missing.push('monday');
  if (!bundle.bots) missing.push('bots');
  if (!bundle.calendar) missing.push('calendar');
  if (!bundle.inbox) missing.push('inbox');
  if (!bundle.campaigns) missing.push('campaigns');

  const quotes = bundle.monday?.quotes ?? [];
  const open = quotes.filter((quote) => !won(quote.status) && !lost(quote.status)).length;
  const sent30 = quotes.filter((quote) => daysSince(quote.sentAt, now) <= 30 && daysSince(quote.sentAt, now) >= 0).length;
  const wonN = quotes.filter((quote) => won(quote.status)).length;
  const lostN = quotes.filter((quote) => lost(quote.status)).length;
  const closed = wonN + lostN;
  const conversion = closed > 0 ? Math.round((wonN / closed) * 1000) / 10 : null;
  const quoteState: HealthState | 'missing' = !bundle.monday
    ? 'missing'
    : conversion == null
      ? worseWhenHigh(open, HEALTH_THRESHOLDS.openQuotes.green, HEALTH_THRESHOLDS.openQuotes.yellow)
      : worseWhenLow(conversion, HEALTH_THRESHOLDS.conversion.green, HEALTH_THRESHOLDS.conversion.yellow);

  const leads = bundle.monday?.leads ?? [];
  const new7 = leads.filter((lead) => daysSince(lead.createdAt, now) <= 7 && daysSince(lead.createdAt, now) >= 0).length;
  const new30 = leads.filter((lead) => daysSince(lead.createdAt, now) <= 30 && daysSince(lead.createdAt, now) >= 0).length;

  const tasks = bundle.monday?.tasks ?? [];
  const openTasks = tasks.filter((task) => !done(task.status));
  const byStatusMap = new Map<string, number>();
  for (const task of tasks) {
    const status = clean(task.status || 'ללא סטטוס');
    byStatusMap.set(status, (byStatusMap.get(status) ?? 0) + 1);
  }
  const today = jerusalemDay(now);
  const overdue = openTasks.filter((task) => {
    const due = dueDay(task.dueDate);
    return Boolean(due && due < today);
  }).length;
  const activeProjects = new Set(openTasks.map((task) => task.board).filter(Boolean)).size;

  const ownerMap = new Map<string, number>();
  for (const task of openTasks) {
    const owner = clean(task.owner || 'ללא בעלים');
    ownerMap.set(owner, (ownerMap.get(owner) ?? 0) + 1);
  }
  const owners = [...ownerMap.entries()].map(([owner, count]) => ({ owner, open: count })).sort((a, b) => b.open - a.open);
  const maxLoad = owners[0]?.open ?? 0;

  const boards = (bundle.monday?.financeSummary.boards ?? [])
    .filter((board) => !board.name.includes(BANK) && !board.byStatus.some((row) => row.status.includes(BANK)))
    .map((board) => ({
      name: clean(board.name),
      byStatus: board.byStatus.map((row) => ({ status: clean(row.status), count: row.count, total: row.total })),
    }));
  const financeLate = boards.some((board) => board.byStatus.some((row) => /איחור|overdue/i.test(row.status) && row.count > 0));

  const threads = bundle.inbox?.threads ?? [];
  const unread = threads.filter((thread) => thread.unread).length;
  const importantN = threads.filter((thread) => thread.unread && important(thread.labels)).length;

  const start = jerusalemDay(now);
  const end = shiftDay(start, 6);
  const meetings = (bundle.calendar?.events ?? []).filter((event) => {
    const day = jerusalemDay(new Date(event.start));
    return day >= start && day <= end;
  }).length;

  const bots = bundle.bots?.bots ?? [];
  const active = bots.filter((bot) => bot.status === 'active').length;
  const idle = bots.filter((bot) => bot.status === 'idle').length;
  const unknown = bots.filter((bot) => bot.status === 'unknown').length;

  return {
    generatedAt: now.toISOString(),
    missing,
    quotes: { open, sent30, won: wonN, lost: lostN, conversion, state: quoteState },
    leads: {
      new7,
      new30,
      state: !bundle.monday ? 'missing' : new7 >= HEALTH_THRESHOLDS.newLeads7.green ? 'green' : 'yellow',
    },
    execution: {
      activeProjects,
      byStatus: [...byStatusMap.entries()].map(([status, count]) => ({ status, count })),
      overdue,
      state: !bundle.monday ? 'missing' : worseWhenHigh(overdue, HEALTH_THRESHOLDS.overdue.green, HEALTH_THRESHOLDS.overdue.yellow),
    },
    finance: {
      boards,
      state: !bundle.monday ? 'missing' : financeLate ? 'red' : 'green',
    },
    team: {
      owners,
      state: !bundle.monday ? 'missing' : worseWhenHigh(maxLoad, HEALTH_THRESHOLDS.ownerLoad.green, HEALTH_THRESHOLDS.ownerLoad.yellow),
    },
    inbox: {
      unread,
      important: importantN,
      state: !bundle.inbox ? 'missing' : worseWhenHigh(unread, HEALTH_THRESHOLDS.unread.green, HEALTH_THRESHOLDS.unread.yellow),
    },
    calendar: {
      meetingsThisWeek: meetings,
      state: !bundle.calendar ? 'missing' : worseWhenHigh(meetings, HEALTH_THRESHOLDS.meetings.green, HEALTH_THRESHOLDS.meetings.yellow),
    },
    bots: {
      active,
      idle,
      unknown,
      state: !bundle.bots ? 'missing' : bots.length > 0 && active < HEALTH_THRESHOLDS.botsActive.green ? 'red' : idle > active ? 'yellow' : 'green',
    },
    campaigns: {
      leads: (bundle.campaigns?.campaigns ?? []).reduce((sum, campaign) => sum + campaign.leads, 0),
      spend: (bundle.campaigns?.campaigns ?? []).reduce((sum, campaign) => sum + campaign.spend, 0),
      state: !bundle.campaigns ? 'missing' : 'green',
    },
    alerts: computeAlerts(bundle, now),
  };
}

export function briefingPayload(now = new Date()) {
  const report = computeHealth(loadSnapshots(), now);
  return {
    generatedAt: report.generatedAt,
    missing: report.missing,
    health: {
      quotes: report.quotes,
      leads: report.leads,
      execution: report.execution,
      finance: report.finance,
      team: report.team,
      inbox: report.inbox,
      calendar: report.calendar,
      bots: report.bots,
      campaigns: report.campaigns,
    },
    alertCount: report.alerts.length,
    alerts: report.alerts.slice(0, 5),
    cash: briefingCash(now),
    quotesFollowUp: briefingQuotes(now),
    summary: homeInsights(now).map((sentence) => sentence.text),
  };
}

function briefingQuotes(now: Date) {
  const view = quotesFollowUp(readMondaySnapshot(), readSumitSnapshot(), now);
  return {
    count: view.needsFollowUp,
    totalAmount: view.followUpAmount,
    top: view.top,
  };
}

function briefingCash(now: Date) {
  const finance = readFinanceSnapshot();
  const today = jerusalemDay(now);
  const cash = cashPosition(finance?.bankBalances, today);
  const horizon = new Date(Date.parse(`${today}T12:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10);
  const outflowsNext7Days = (finance?.outflows?.items ?? [])
    .filter((item) => item.status === 'planned' && item.date && item.date >= today && item.date <= horizon)
    .reduce((sum, item) => sum + (item.amount ?? 0), 0);
  const risks = riskScore({
    costs: finance?.projectCosts,
    monday: readMondaySnapshot(),
    whatsapp: readWhatsappSnapshot(),
    history: finance?.paymentHistory,
    now,
  })
    .slice(0, 3)
    .map((row) => ({ name: row.name, score: row.score, reasons: row.reasons }));
  const approvals = approvalQueue({
    timeless: readTimelessSnapshot(),
    sumit: readSumitSnapshot(),
    whatsapp: readWhatsappSnapshot(),
  }).length;
  return {
    balance: cash.hasFresh ? cash.opening : null,
    asOf: cash.asOf,
    outflowsNext7Days,
    collections: {
      openCount: finance?.receivables?.summary.openCount ?? null,
      openAmount: finance?.receivables && finance.receivables.summary.openWithAmount > 0 ? finance.receivables.summary.openAmountTotal : null,
    },
    risks,
    approvals,
  };
}
