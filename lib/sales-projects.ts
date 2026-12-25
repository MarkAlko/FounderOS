import { RISK_WEIGHTS } from '@/lib/metrics/definitions';
import type { MondaySnapshot } from '@/lib/monday-snapshot';
import type { PaymentHistory, ProjectCosts, SumitSnapshot, TimelessSnapshot, WhatsappSnapshot } from '@/lib/management-snapshots';
import { displayName } from '@/lib/pii';
import { inferQuoteCompany } from '@/lib/quote-company';

const DAY = 86_400_000;

function clean(value: string | null | undefined): string {
  return displayName(value, '');
}

function daysSince(iso: string, now: Date): number {
  const at = Date.parse(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(at)) return 0;
  return Math.floor((now.getTime() - at) / DAY);
}

export type QuoteBucket = 'draft' | 'sent' | 'approved';

export function mondayBucket(status: string): QuoteBucket | 'lost' {
  if (/won|נסגר|אושר|הומר|שולם/i.test(status)) return 'approved';
  if (/lost|הפסד|נדחה|לא רלוונטי/i.test(status)) return 'lost';
  if (/draft|טיוטה/i.test(status)) return 'draft';
  return 'sent';
}

export function quotesFunnel(monday: MondaySnapshot | null, sumit: SumitSnapshot | null, now: Date) {
  const rows = [
    ...(monday?.quotes ?? []).map((quote) => ({
      id: quote.id,
      source: 'monday' as const,
      company: inferQuoteCompany({
        company: quote.company,
        board: quote.board,
        location: monday?.leads.find((lead) => fuzzyMatch(quote.client, lead.name))?.city,
      }).company,
      client: clean(quote.client),
      amount: quote.amount > 0 ? quote.amount : 0,
      bucket: mondayBucket(quote.status),
      date: quote.sentAt.slice(0, 10),
      updatedAt: quote.updatedAt,
      stale: daysSince(quote.updatedAt, now) >= 7,
    })),
    ...(sumit?.quotes ?? []).map((quote) => ({
      id: quote.id,
      source: 'sumit' as const,
      company: quote.company,
      client: clean(quote.clientName),
      amount: quote.amountBeforeVat,
      bucket: quote.status as QuoteBucket,
      date: quote.date,
      updatedAt: quote.date,
      stale: daysSince(quote.date, now) >= 7 && quote.status !== 'approved',
    })),
  ];
  const companies = ['מ.ר.ק ביצוע', 'סופרווד ישראל', 'דגל העתיד'];
  const byCompany = companies.map((company) => {
    const mine = rows.filter((row) => row.company === company);
    const approved = mine.filter((row) => row.bucket === 'approved');
    const closed = mine.filter((row) => row.bucket === 'approved' || row.bucket === 'lost');
    const closeDays = approved
      .map((row) => daysSince(row.date, new Date(row.updatedAt.length === 10 ? `${row.updatedAt}T12:00:00Z` : row.updatedAt)))
      .filter((days) => days >= 0);
    return {
      company,
      draft: mine.filter((row) => row.bucket === 'draft').length,
      sent: mine.filter((row) => row.bucket === 'sent').length,
      approved: approved.length,
      conversion: closed.length ? Math.round((approved.length / closed.length) * 1000) / 10 : null,
      closeDays: closeDays.length ? Math.round(closeDays.reduce((sum, days) => sum + days, 0) / closeDays.length) : null,
    };
  });
  return {
    rows,
    byCompany,
    draft: rows.filter((row) => row.bucket === 'draft').length,
    sent: rows.filter((row) => row.bucket === 'sent').length,
    approved: rows.filter((row) => row.bucket === 'approved').length,
    stale: rows.filter((row) => row.stale),
  };
}

function tokens(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((token) => token.length >= 2);
}

export function fuzzyMatch(left: string, right: string): boolean {
  const a = new Set(tokens(left));
  const b = tokens(right);
  if (a.size === 0 || b.length === 0) return false;
  const hit = b.filter((token) => a.has(token)).length;
  return hit >= 1 && hit / Math.min(a.size, b.length) >= 0.5;
}

export function projectsView(input: {
  costs: ProjectCosts | null | undefined;
  monday: MondaySnapshot | null;
  timeless: TimelessSnapshot | null;
  whatsapp: WhatsappSnapshot | null;
}) {
  const projects = (input.costs?.projects ?? []).map((project) => {
    const name = clean(project.project || project.client) || 'פרויקט';
    const hay = `${project.project ?? ''} ${project.client ?? ''}`;
    return {
      id: project.id,
      name,
      client: clean(project.client),
      stage: clean(project.stage) || 'בלי שלב',
      value: project.quotedAmount,
      meetings: (input.timeless?.meetings ?? []).filter((meeting) => fuzzyMatch(hay, `${meeting.clientOrProject} ${meeting.title}`)).map((meeting) => clean(meeting.title)),
      whatsapp: (input.whatsapp?.items ?? []).filter((item) => item.status === 'open' && fuzzyMatch(hay, item.clientOrProject)).map((item) => clean(item.summary)),
      tasks: (input.monday?.tasks ?? []).filter((task) => fuzzyMatch(hay, `${task.name} ${task.board}`)).map((task) => clean(task.name)),
    };
  });
  const stages = [...new Set(projects.map((project) => project.stage))];
  return { projects, stages };
}

export function riskScore(input: {
  costs: ProjectCosts | null | undefined;
  monday: MondaySnapshot | null;
  whatsapp: WhatsappSnapshot | null;
  history: PaymentHistory | null | undefined;
  now: Date;
}) {
  const today = input.now;
  return (input.costs?.projects ?? []).map((project) => {
    const name = clean(project.project || project.client) || 'פרויקט';
    const hay = `${project.project ?? ''} ${project.client ?? ''}`;
    const reasons: string[] = [];
    let score = 0;
    const pay = input.history?.clients.find((row) => row.client && project.client && row.client === project.client);
    if ((pay?.avgDaysToPay ?? 0) >= 45) {
      score += RISK_WEIGHTS.slowPayer;
      reasons.push('הלקוח משלם לאט');
    }
    const overdue = (input.monday?.tasks ?? []).filter((task) => fuzzyMatch(hay, `${task.name} ${task.board}`) && task.dueDate && task.dueDate < today.toISOString().slice(0, 10) && !/done|הושלם|סגור/i.test(task.status));
    if (overdue.length) {
      score += RISK_WEIGHTS.overdueTasks;
      reasons.push('יש משימות באיחור');
    }
    const stale = project.updatedAt ? daysSince(project.updatedAt, today) : 0;
    if (stale >= 14) {
      score += RISK_WEIGHTS.staleUpdate;
      reasons.push(`אין עדכון ${stale} ימים`);
    }
    const openWa = (input.whatsapp?.items ?? []).filter((item) => item.status === 'open' && fuzzyMatch(hay, item.clientOrProject));
    if (openWa.length) {
      score += RISK_WEIGHTS.whatsappOpen;
      reasons.push('יש פנייה פתוחה');
    }
    if (/תקוע|stuck/i.test(project.stage)) {
      score += RISK_WEIGHTS.stuckStage;
      reasons.push('השלב תקוע');
    }
    if ((project.quotedAmount ?? 0) >= 100000) {
      score += RISK_WEIGHTS.quoteAtStake;
      reasons.push('סכום גבוה בסיכון');
    }
    return { id: project.id, name, client: clean(project.client), score: Math.min(100, score), reasons: reasons.length ? reasons : ['אין סימן סיכון בולט'] };
  }).sort((a, b) => b.score - a.score);
}
