import { describe, expect, test } from 'vitest';
import { approvalQueue, botsByCategory } from '@/lib/team-comms';

describe('stage 5 team and communication', () => {
  test('bots are counted by category, and the approval queue is view-only items', () => {
    const groups = botsByCategory({
      generatedAt: '2026-12-24T10:00:00.000Z',
      bots: [
        { id: 'a', name: 'א', role: '', category: 'mail', lastActiveAt: null, status: 'active', routines: [], recentWork: [], openItems: [] },
        { id: 'b', name: 'ב', role: '', category: 'mail', lastActiveAt: null, status: 'idle', routines: [], recentWork: [], openItems: [] },
      ],
      errors: [],
    });
    expect(groups).toEqual([{ category: 'mail', active: 1, idle: 1 }]);
    const queue = approvalQueue({
      timeless: {
        generatedAt: '2026-12-24T10:00:00+02:00',
        source: 'סיכום',
        windowDays: 30,
        windowStart: '2026-11-24',
        meetings: [{ id: 'tl-1', date: '2026-12-24', title: 'פגישה', clientOrProject: 'אתר', kind: 'meeting', decisions: [], actionItems: [{ task: 'לאשר שרטוט', owner: 'מארק', dueDate: 'בהקדם' }] }],
        errors: [],
      },
      sumit: {
        generatedAt: '2026-12-24T10:00:00+02:00',
        windowDays: 60,
        windowStart: '2026-10-25',
        source: 'בוט',
        quotes: [{ id: 'sq-1', company: 'מ.ר.ק ביצוע', clientName: 'לקוח', project: 'אתר', amountBeforeVat: 1, status: 'draft', date: '2026-12-20', quoteNumber: null, sourceBot: 'בוט' }],
        errors: [],
      },
      whatsapp: {
        generatedAt: '2026-12-24T10:00:00+02:00',
        windowDays: 14,
        windowStart: '2026-12-10',
        sourceBots: ['בוט'],
        items: [{ id: 'wa-1', date: '2026-12-20', clientOrProject: 'אתר', summary: 'ממתין', status: 'open', sourceBot: 'בוט' }],
        errors: [],
      },
    });
    expect(queue.map((item) => item.source)).toEqual(['פגישה', 'טיוטת הצעה', 'וואטסאפ']);
  });
});
