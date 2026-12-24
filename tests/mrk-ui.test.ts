import { describe, expect, test } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { NAV_TOP } from '@/lib/nav';
import { createElement, type ReactElement } from 'react';

const LATIN = /[A-Za-z]{3,}/g;
const ALLOW = new Set(['MRK']);

function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/gi, ' ');
}

async function renderPage(load: () => Promise<{ default: (props?: unknown) => unknown }>): Promise<string> {
  const Page = (await load()).default;
  const node = await Page({});
  return renderToStaticMarkup(node as ReactElement);
}

describe('ממשק MRK', () => {
  test('הניווט העליון הוא לכל היותר 7 פריטים', () => {
    expect(NAV_TOP.length).toBeLessThanOrEqual(7);
  });

  test('עמודי המפתח לא מציגים אנגלית', async () => {
    const pages = [
      await renderPage(() => import('@/app/page')),
      await renderPage(() => import('@/app/alerts/page')),
      await (async () => {
        const Page = (await import('@/app/cashflow/page')).default;
        const node = await Page({ searchParams: Promise.resolve({}) });
        return renderToStaticMarkup(node as ReactElement);
      })(),
      await renderPage(() => import('@/app/quotes/page')),
      await (async () => {
        const Page = (await import('@/app/ask/page')).default;
        const node = await Page({});
        return renderToStaticMarkup(node as ReactElement);
      })(),
      await renderPage(() => import('@/app/campaigns/page')),
      await renderPage(() => import('@/app/trends/page')),
      await renderPage(() => import('@/app/m/page')),
      await renderPage(() => import('@/app/metrics-definitions/page')),
    ];
    for (const html of pages) {
      const words = visibleText(html).match(LATIN) ?? [];
      const stray = words.filter((word) => !ALLOW.has(word));
      expect(stray, stray.join(', ')).toEqual([]);
    }
  });
});

void createElement;
