/**
 * מעקב הצעות עד סגירה.
 * המיפוי ממצב הלוח לשלב נמצא כאן, כדי שאפשר יהיה לשנות אותו בלי לגעת במסך.
 *
 * מאנדיי, לפי טקסט הסטטוס:
 * - טיוטה / draft → טיוטה (עוד לא נשלחה, לא נכנסת למעקב)
 * - מעקב / follow → במעקב
 * - משא ומתן / מו״מ / negotiat → משא ומתן
 * - נסגר / אושר / won / שולם → נסגרה
 * - נדחה / הפסד / lost / לא רלוונטי → נדחתה
 * - כל סטטוס אחר, כולל נשלח → נשלחה
 *
 * מערכת ההצעות שולחת רק draft, sent, approved:
 * - draft → טיוטה
 * - sent → נשלחה
 * - approved → נסגרה
 */
import { HEALTH_THRESHOLDS } from '@/lib/health-thresholds';
import type { MondaySnapshot } from '@/lib/monday-snapshot';
import type { SumitSnapshot } from '@/lib/management-snapshots';
import { fuzzyMatch } from '@/lib/sales-projects';
import { inferQuoteCompany } from '@/lib/quote-company';
import { displayName } from '@/lib/pii';

const DAY = 86_400_000;
export const QUOTE_COMPANIES = ['מ.ר.ק ביצוע', 'סופרווד ישראל', 'דגל העתיד'] as const;

export type QuoteStage = 'draft' | 'sent' | 'followup' | 'negotiation' | 'won' | 'lost';
export type QuoteUrgency = 'risk' | 'follow' | 'ok' | 'closed';

export const QUOTE_STAGE_LABEL: Record<QuoteStage, string> = {
  draft: 'טיוטה',
  sent: 'נשלחה',
  followup: 'במעקב',
  negotiation: 'משא ומתן',
  won: 'נסגרה',
  lost: 'נדחתה',
};

/** סדר הבדיקה קובע. הכלל הראשון שמתאים מנצח. */
export const MONDAY_STAGE_RULES: { stage: QuoteStage; match: RegExp }[] = [
  { stage: 'lost', match: /lost|הפסד|נדח|לא רלוונטי/i },
  { stage: 'won', match: /won|נסגר|אושר|הומר|שולם/i },
  { stage: 'negotiation', match: /משא|מו״מ|מו"מ|negotiat|ממתין להחלטת/i },
  { stage: 'followup', match: /מעקב|follow|בטיפול/i },
  { stage: 'draft', match: /draft|טיוטה|יש להכין/i },
  { stage: 'sent', match: /.*/ },
];

export function mondayQuoteStage(status: string): QuoteStage {
  return MONDAY_STAGE_RULES.find((rule) => rule.match.test(status))?.stage ?? 'sent';
}

export function sumitQuoteStage(status: 'draft' | 'sent' | 'approved'): QuoteStage {
  if (status === 'draft') return 'draft';
  if (status === 'approved') return 'won';
  return 'sent';
}

function clean(value: string | null | undefined): string {
  return displayName(value, 'לקוח');
}

function daysSince(iso: string, now: Date): number {
  const at = Date.parse(iso.length === 10 ? `${iso}T12:00:00Z` : iso);
  if (Number.isNaN(at)) return 0;
  return Math.max(0, Math.floor((now.getTime() - at) / DAY));
}

export { inferQuoteCompany } from '@/lib/quote-company';

function amountsMatch(left: number | null, right: number | null): boolean {
  if (left == null || right == null) return false;
  return Math.abs(left - right) <= 1;
}

function openStage(stage: QuoteStage): boolean {
  return stage === 'sent' || stage === 'followup' || stage === 'negotiation';
}

export type FollowUpQuote = {
  id: string;
  client: string;
  company: string;
  amount: number | null;
  stage: QuoteStage;
  stageLabel: string;
  daysSinceSent: number;
  daysSinceUpdate: number;
  urgency: QuoteUrgency;
  urgencyLabel: string;
  matched: boolean;
  updatedAt: string;
  stale: boolean;
  companyGuessed: boolean;
  sentAt: string;
};

function urgencyOf(stage: QuoteStage, daysSinceUpdate: number): { urgency: QuoteUrgency; label: string } {
  if (!openStage(stage)) return { urgency: 'closed', label: stage === 'draft' ? 'טיוטה' : 'סגורה' };
  if (daysSinceUpdate >= HEALTH_THRESHOLDS.quoteFollowUp.riskDays) return { urgency: 'risk', label: 'בסיכון' };
  if (daysSinceUpdate >= HEALTH_THRESHOLDS.quoteFollowUp.needsDays) return { urgency: 'follow', label: 'דורש מעקב' };
  return { urgency: 'ok', label: 'בזמן' };
}

const URGENCY_RANK: Record<QuoteUrgency, number> = { risk: 0, follow: 1, ok: 2, closed: 3 };

export function quotesFollowUp(monday: MondaySnapshot | null, sumit: SumitSnapshot | null, now = new Date(), company?: string) {
  const rows: FollowUpQuote[] = (monday?.quotes ?? []).map((quote) => {
    const stage = mondayQuoteStage(quote.status);
    const daysSinceUpdate = daysSince(quote.updatedAt, now);
    const urgency = urgencyOf(stage, daysSinceUpdate);
    const lead = (monday?.leads ?? []).find((row) => fuzzyMatch(quote.client, row.name));
    const inferred = inferQuoteCompany({ company: quote.company, board: quote.board, location: lead?.city });
    return {
      id: `monday:${quote.id}`,
      client: clean(quote.client) || 'לקוח',
      company: inferred.company,
      companyGuessed: inferred.guessed,
      sentAt: quote.sentAt,
      amount: Number.isFinite(quote.amount) && quote.amount > 0 ? quote.amount : null,
      stage,
      stageLabel: QUOTE_STAGE_LABEL[stage],
      daysSinceSent: daysSince(quote.sentAt, now),
      daysSinceUpdate,
      urgency: urgency.urgency,
      urgencyLabel: urgency.label,
      matched: false,
      updatedAt: quote.updatedAt,
      stale: daysSinceUpdate > HEALTH_THRESHOLDS.staleDays,
    };
  });

  for (const quote of sumit?.quotes ?? []) {
    const client = clean(quote.clientName) || 'לקוח';
    const amount = quote.amountBeforeVat;
    const match = rows.find((row) => !row.matched && row.id.startsWith('monday:') && fuzzyMatch(row.client, client) && amountsMatch(row.amount, amount));
    if (match) {
      match.matched = true;
      if (match.company === 'בלי חברה') match.company = quote.company;
      continue;
    }
    const stage = sumitQuoteStage(quote.status);
    const daysSinceUpdate = daysSince(quote.date, now);
    const urgency = urgencyOf(stage, daysSinceUpdate);
    rows.push({
      id: `sumit:${quote.id}`,
      client,
      company: quote.company,
      companyGuessed: false,
      sentAt: quote.date,
      amount: amount != null && amount > 0 ? amount : null,
      stage,
      stageLabel: QUOTE_STAGE_LABEL[stage],
      daysSinceSent: daysSince(quote.date, now),
      daysSinceUpdate,
      urgency: urgency.urgency,
      urgencyLabel: urgency.label,
      matched: false,
      updatedAt: quote.date,
      stale: daysSinceUpdate > HEALTH_THRESHOLDS.staleDays,
    });
  }

  const filtered = company ? rows.filter((row) => row.company === company) : rows;
  const open = filtered.filter((row) => openStage(row.stage));
  const openAmount = open.reduce((sum, row) => sum + (row.amount ?? 0), 0);
  const openWithAmount = open.filter((row) => row.amount != null).length;
  const needsFollowUp = open.filter((row) => row.urgency === 'follow' || row.urgency === 'risk');
  const closed90 = filtered.filter((row) => row.id.startsWith('monday:') && (row.stage === 'won' || row.stage === 'lost') && daysSince(row.updatedAt, now) <= 90);
  const won90 = closed90.filter((row) => row.stage === 'won');
  const closeDays = won90
    .filter((row) => row.sentAt && row.updatedAt && row.daysSinceSent > row.daysSinceUpdate)
    .map((row) => row.daysSinceSent - row.daysSinceUpdate);
  const enoughClosed = closed90.length >= 3 && won90.length > 0 && closed90.some((row) => row.stage === 'lost');
  const buckets = ['0–6', '7–20', '21+'] as const;
  const chart = QUOTE_COMPANIES.map((name) => ({
    company: name,
    buckets: buckets.map((bucket) => ({
      bucket,
      count: open.filter((row) => row.company === name && bucketOf(row.daysSinceSent) === bucket).length,
    })),
  }));

  const sorted = [...filtered].sort((a, b) => URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency] || b.daysSinceUpdate - a.daysSinceUpdate);

  return {
    connected: Boolean(monday || sumit),
    rows: sorted,
    openCount: open.length,
    openAmount: openWithAmount ? openAmount : null,
    needsFollowUp: needsFollowUp.length,
    followUpAmount: needsFollowUp.some((row) => row.amount != null) ? needsFollowUp.reduce((sum, row) => sum + (row.amount ?? 0), 0) : null,
    winRate: enoughClosed ? Math.round((won90.length / closed90.length) * 1000) / 10 : null,
    winRateReason: enoughClosed ? null : closed90.length < 3 ? 'יש פחות מ־3 הצעות שנסגרו או נדחו במאנדיי ב־90 הימים האחרונים.' : 'חסרות הצעות שנסגרו או נדחו, ולכן אין שיעור אמין.',
    avgDaysToClose: closeDays.length >= 3 ? Math.round(closeDays.reduce((sum, days) => sum + days, 0) / closeDays.length) : null,
    closeDaysReason: closeDays.length >= 3 ? null : 'אין מספיק הצעות שנסגרו עם תאריך שליחה ותאריך סגירה שונים.',
    chart,
    top: needsFollowUp
      .slice()
      .sort((a, b) => URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency] || b.daysSinceUpdate - a.daysSinceUpdate)
      .slice(0, 5)
      .map((row) => ({
        client: row.client,
        company: row.company,
        amount: row.amount,
        stage: row.stageLabel,
        daysSinceUpdate: row.daysSinceUpdate,
        urgency: row.urgencyLabel,
        matched: row.matched,
      })),
  };
}

function bucketOf(days: number): '0–6' | '7–20' | '21+' {
  if (days >= 21) return '21+';
  if (days >= 7) return '7–20';
  return '0–6';
}
