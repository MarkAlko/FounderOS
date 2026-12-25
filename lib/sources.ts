import { readBotsSnapshot } from '@/lib/bots-snapshot';
import { readCampaignsSnapshot, readFinanceSnapshot, readSumitSnapshot, readTimelessSnapshot, readWhatsappSnapshot } from '@/lib/management-snapshots';
import { readMondaySnapshot, snapshotReadDir } from '@/lib/monday-snapshot';
import { readCalendarSnapshot, readInboxSnapshot, readKnowledgeSnapshot } from '@/lib/office-snapshots';

export type SourceStatus = {
  id: string;
  present: boolean;
  updatedAt: string | null;
  rows: number;
};

export function sourceStatuses(): SourceStatus[] {
  const monday = readMondaySnapshot();
  const bots = readBotsSnapshot();
  const calendar = readCalendarSnapshot();
  const inbox = readInboxSnapshot();
  const knowledge = readKnowledgeSnapshot();
  const timeless = readTimelessSnapshot();
  const whatsapp = readWhatsappSnapshot();
  const sumit = readSumitSnapshot();
  const finance = readFinanceSnapshot();
  const campaigns = readCampaignsSnapshot();
  return [
    { id: 'monday', present: Boolean(monday), updatedAt: monday?.generatedAt ?? null, rows: (monday?.tasks.length ?? 0) + (monday?.leads.length ?? 0) + (monday?.quotes.length ?? 0) },
    { id: 'bots', present: Boolean(bots), updatedAt: bots?.generatedAt ?? null, rows: bots?.bots.length ?? 0 },
    { id: 'calendar', present: Boolean(calendar), updatedAt: calendar?.generatedAt ?? null, rows: calendar?.events.length ?? 0 },
    { id: 'inbox', present: Boolean(inbox), updatedAt: inbox?.generatedAt ?? null, rows: inbox?.threads.length ?? 0 },
    { id: 'knowledge', present: Boolean(knowledge), updatedAt: knowledge?.generatedAt ?? null, rows: knowledge?.pages.length ?? 0 },
    { id: 'timeless', present: Boolean(timeless), updatedAt: timeless?.generatedAt ?? null, rows: timeless?.meetings.length ?? 0 },
    { id: 'whatsapp', present: Boolean(whatsapp), updatedAt: whatsapp?.generatedAt ?? null, rows: whatsapp?.items.length ?? 0 },
    { id: 'sumit', present: Boolean(sumit), updatedAt: sumit?.generatedAt ?? null, rows: sumit?.quotes.length ?? 0 },
    { id: 'finance', present: Boolean(finance), updatedAt: finance?.bankBalances?.generatedAt ?? finance?.receivables?.generatedAt ?? null, rows: (finance?.bankBalances?.accounts.length ?? 0) + (finance?.receivables?.items.length ?? 0) },
    { id: 'campaigns', present: Boolean(campaigns), updatedAt: campaigns?.generatedAt ?? null, rows: campaigns?.campaigns.length ?? 0 },
  ];
}

const PAGE_SOURCES: Record<string, string[]> = {
  '/': ['monday', 'finance', 'calendar', 'bots', 'inbox'],
  '/cashflow': ['finance', 'sumit'],
  '/collections': ['finance'],
  '/profitability': ['finance'],
  '/finances': ['monday', 'finance'],
  '/quotes': ['monday', 'sumit'],
  '/quotes/follow-up': ['monday', 'sumit'],
  '/funnel': ['monday'],
  '/campaigns': ['campaigns', 'monday'],
  '/projects': ['finance', 'monday', 'timeless', 'whatsapp'],
  '/risk': ['finance', 'monday', 'whatsapp'],
  '/tasks': ['monday'],
  '/calendar': ['calendar'],
  '/meetings': ['timeless'],
  '/whatsapp': ['whatsapp'],
  '/inbox': ['inbox', 'calendar'],
  '/bots': ['bots', 'timeless', 'sumit', 'whatsapp'],
  '/approvals': ['timeless', 'sumit', 'whatsapp'],
  '/ask': ['monday', 'finance', 'calendar', 'timeless', 'whatsapp', 'sumit', 'inbox'],
  '/alerts': ['monday', 'bots', 'inbox'],
};

export function sourcesHealth() {
  const sources = sourceStatuses();
  const byId = Object.fromEntries(sources.map((source) => [source.id, source]));
  return {
    dir: snapshotReadDir(),
    sources,
    pages: Object.entries(PAGE_SOURCES).map(([href, ids]) => ({
      href,
      sources: ids.map((id) => byId[id]),
      rows: ids.reduce((sum, id) => sum + (byId[id]?.rows ?? 0), 0),
    })),
  };
}
