import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { DEFAULT_OFF, normalizeOff, offModuleFor, visibleGroups } from '@/lib/modules';
import { digitViewsFor, navTooltip, DIGIT_VIEWS } from '@/lib/nav';

/** Settings → Modules (lib/modules.ts): switch views on and off per install. */
describe('modules', () => {
  let dir: string;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'glados-modules-'));
    process.env.GLADOS_MODULES_FILE = path.join(dir, 'modules.json');
  });
  afterEach(() => {
    delete process.env.GLADOS_MODULES_FILE;
    fs.rmSync(dir, { recursive: true, force: true });
  });

  // FounderOS shows the whole system on a fresh install; Settings switches modules off.
  test('a fresh install has every module on', async () => {
    const { getModulesOff } = await import('@/lib/modules-server');
    expect(DEFAULT_OFF).toEqual([]);
    expect(getModulesOff()).toEqual([]);
  });

  test('the API switches one module and keeps the choice on disk', async () => {
    const { GET, POST } = await import('@/app/api/settings/modules/route');
    const post = (body: unknown) => POST(new Request('http://x/api/settings/modules', { method: 'POST', body: JSON.stringify(body) }));
    let r = await (await post({ href: '/cashflow', on: true })).json();
    expect(r.off).not.toContain('/cashflow');
    r = await (await post({ href: '/quotes', on: false })).json();
    expect(r.off).toContain('/quotes');
    expect((await (await GET()).json()).off).toEqual(r.off);
    expect(JSON.parse(fs.readFileSync(process.env.GLADOS_MODULES_FILE!, 'utf8')).off).toEqual(r.off);
    // Home and Settings cannot be switched off; unknown hrefs are refused
    expect((await post({ href: '/setup', on: false })).status).toBe(400);
    expect((await post({ href: '/', on: false })).status).toBe(400);
    expect((await post({ href: '/nope', on: false })).status).toBe(400);
  });

  test('a broken file falls back to the default instead of failing', async () => {
    fs.writeFileSync(process.env.GLADOS_MODULES_FILE!, '{not json');
    const { getModulesOff } = await import('@/lib/modules-server');
    expect(getModulesOff().sort()).toEqual([...DEFAULT_OFF].sort());
  });

  test('off modules leave the sidebar, digit keys and tooltips; an emptied group drops out', () => {
    expect(normalizeOff(['/quotes', '/quotes', '/', '/setup', 42, '/x'])).toEqual(['/quotes']);
    const off = ['/quotes', '/quotes/follow-up', '/funnel', '/campaigns'];
    const items = visibleGroups(off).flatMap((g) => g.items.map((i) => i.href));
    for (const h of off) expect(items).not.toContain(h);
    expect(digitViewsFor([])).toEqual(DIGIT_VIEWS);
    expect(digitViewsFor(['/cashflow'])).toEqual(['/', '/quotes', '/projects', '/calendar', '/bots', '/ask']);
    expect(navTooltip('/cashflow', 'full', [])?.digit).toBe(2);
    expect(visibleGroups(['/quotes', '/quotes/follow-up', '/funnel', '/campaigns']).some((g) => g.id === 'sales')).toBe(false);
  });

  test('a switched-off page is gated, sub-routes included', () => {
    expect(offModuleFor('/quotes', ['/quotes'])).toBe('/quotes');
    expect(offModuleFor('/collections', ['/collections'])).toBe('/collections');
    expect(offModuleFor('/finances', ['/quotes'])).toBeNull();
    expect(offModuleFor('/setup', ['/trading'])).toBeNull();
  });
});
