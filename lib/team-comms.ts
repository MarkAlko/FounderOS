import type { BotsSnapshot } from '@/lib/bots-snapshot';
import type { SumitSnapshot, TimelessSnapshot, WhatsappSnapshot } from '@/lib/management-snapshots';
import { redactPii } from '@/lib/pii';

function clean(value: string | null | undefined): string {
  return redactPii(value ?? '').slice(0, 140);
}

export function botsByCategory(snapshot: BotsSnapshot | null) {
  const bots = snapshot?.bots ?? [];
  const categories = [...new Set(bots.map((bot) => bot.category))];
  return categories.map((category) => ({
    category,
    active: bots.filter((bot) => bot.category === category && bot.status === 'active').length,
    idle: bots.filter((bot) => bot.category === category && bot.status === 'idle').length,
  }));
}

export function approvalQueue(input: { timeless: TimelessSnapshot | null; sumit: SumitSnapshot | null; whatsapp: WhatsappSnapshot | null }) {
  const items: { id: string; title: string; source: string; href: string }[] = [];
  for (const meeting of input.timeless?.meetings ?? []) {
    for (const action of meeting.actionItems) {
      if (!action.owner || !/מארק|mark/i.test(action.owner)) continue;
      items.push({ id: `${meeting.id}:${action.task}`, title: clean(action.task), source: 'פגישה', href: '/meetings' });
    }
  }
  for (const quote of input.sumit?.quotes ?? []) {
    if (quote.status !== 'draft') continue;
    items.push({ id: quote.id, title: clean(quote.clientName || quote.project), source: 'טיוטת הצעה', href: '/quotes' });
  }
  for (const item of input.whatsapp?.items ?? []) {
    if (item.status !== 'open') continue;
    items.push({ id: item.id, title: clean(item.summary), source: 'וואטסאפ', href: '/whatsapp' });
  }
  return items;
}
