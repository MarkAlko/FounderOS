import { describe, expect, test } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { NAV_GROUPS, NAV_ITEMS, NAV_ORDER, NAV_EXTRA, NAV_TOP, DIGIT_VIEWS, activeHref, groupOf, navTooltip } from '@/lib/nav';
import { filterCommands, viewCommands } from '@/lib/palette';

const read = (rel: string) => readFileSync(path.join(process.cwd(), rel), 'utf8');
const pageFor = (href: string) => (href === '/' ? 'app/page.tsx' : `app/${href.replace(/^\//, '')}/page.tsx`);

describe('ניווט MRK', () => {
  test('לכל היותר 7 פריטים עליונים, בעברית', () => {
    expect(NAV_TOP.length).toBeLessThanOrEqual(7);
    expect(NAV_GROUPS).toHaveLength(7);
    expect(NAV_TOP.map((item) => item.label)).toEqual([
      'ראשי',
      'כסף',
      'מכירות',
      'פרויקטים',
      'יומן ופגישות',
      'צוות ובוטים',
      'שאל את המערכת',
    ]);
    for (const item of NAV_TOP) expect(item.label).not.toMatch(/[A-Za-z]/);
  });

  test('NAV_ORDER is the unique leaf pages, and every nav route exists', () => {
    expect(NAV_ORDER).toEqual(NAV_ITEMS.map((item) => item.href));
    const all = [...NAV_ORDER, ...NAV_EXTRA.map((item) => item.href)];
    expect(new Set(all).size).toBe(all.length);
    for (const href of all) expect(existsSync(path.join(process.cwd(), pageFor(href))), href).toBe(true);
  });

  test('leftover FounderOS pages stay off the sidebar', () => {
    for (const href of ['/wizard', '/trading', '/social', '/lab', '/brain', '/blueprint', '/agents']) {
      expect(NAV_ORDER).not.toContain(href);
    }
  });

  test('digit keys follow the seven top items', () => {
    expect(DIGIT_VIEWS).toEqual(['/', '/cashflow', '/quotes', '/projects', '/calendar', '/bots', '/ask']);
  });

  test('active routes highlight the leaf page', () => {
    expect(activeHref('/')).toBe('/');
    expect(activeHref('/cashflow')).toBe('/cashflow');
    expect(activeHref('/alerts')).toBe('/alerts');
    expect(activeHref('/login')).toBeNull();
    expect(groupOf('/collections')?.id).toBe('money');
  });

  test('palette finds a Hebrew nav label', () => {
    const cmds = viewCommands();
    expect(filterCommands(cmds, 'תזרים')[0]?.href).toBe('/cashflow');
    expect(filterCommands(cmds, 'הגדרות')[0]?.href).toBe('/setup');
  });

  test('tooltip labels are Hebrew', () => {
    expect(navTooltip('/', 'full')?.label).toBe('ראשי');
    expect(navTooltip('/cashflow', 'rail')?.label).toBe('תזרים');
  });

  test('CommandPalette still reads DIGIT_VIEWS from nav', () => {
    const src = read('components/CommandPalette.tsx');
    expect(src).toMatch(/from '@\/lib\/nav'/);
  });
});
