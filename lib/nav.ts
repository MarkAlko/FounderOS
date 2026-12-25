/**
 * ניווט ראשי של מערכת MRK. שבעה פריטים עליונים בלבד.
 * דפים ישנים של FounderOS נשארים כנתיבים, בלי קישור בתפריט.
 */
import {
  Home,
  Wallet,
  Handshake,
  FolderKanban,
  CalendarDays,
  Users,
  MessageCircleQuestion,
  Wand2,
  type LucideIcon,
} from 'lucide-react';

export const WizardIcon = Wand2;

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  keywords: string;
  match?: string[];
  accent?: 'adpilot';
};

export type NavGroupId = 'home' | 'money' | 'sales' | 'projects' | 'calendar' | 'team' | 'ask';

export type NavGroup = {
  id: NavGroupId;
  title: string | null;
  label: string;
  href: string;
  icon: LucideIcon;
  items: NavItem[];
};

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'home',
    title: null,
    label: 'ראשי',
    href: '/',
    icon: Home,
    items: [{ href: '/', label: 'ראשי', icon: Home, keywords: 'בית ראשי היום' }],
  },
  {
    id: 'money',
    title: 'כסף',
    label: 'כסף',
    href: '/cashflow',
    icon: Wallet,
    items: [
      { href: '/cashflow', label: 'תזרים', icon: Wallet, keywords: 'תזרים מזומן יתרה' },
      { href: '/collections', label: 'גבייה', icon: Wallet, keywords: 'גבייה חובות לקוחות' },
      { href: '/profitability', label: 'רווחיות', icon: Wallet, keywords: 'רווח פרויקט שוליים' },
      { href: '/finances', label: 'סיכום כסף', icon: Wallet, keywords: 'כסף סיכום' },
    ],
  },
  {
    id: 'sales',
    title: 'מכירות',
    label: 'מכירות',
    href: '/quotes',
    icon: Handshake,
    items: [
      { href: '/quotes', label: 'הצעות מחיר', icon: Handshake, keywords: 'הצעות מחיר המרה' },
      { href: '/quotes/follow-up', label: 'מעקב הצעות', icon: Handshake, keywords: 'מעקב הצעות סגירה' },
      { href: '/funnel', label: 'לידים', icon: Handshake, keywords: 'לידים משפך' },
      { href: '/campaigns', label: 'קמפיינים', icon: Handshake, keywords: 'קמפיינים פרסום לידים' },
    ],
  },
  {
    id: 'projects',
    title: 'פרויקטים',
    label: 'פרויקטים',
    href: '/projects',
    icon: FolderKanban,
    items: [
      { href: '/projects', label: 'ביצוע', icon: FolderKanban, keywords: 'פרויקטים ביצוע שלב' },
      { href: '/risk', label: 'סיכון', icon: FolderKanban, keywords: 'סיכון ציון' },
    ],
  },
  {
    id: 'calendar',
    title: 'יומן ופגישות',
    label: 'יומן ופגישות',
    href: '/calendar',
    icon: CalendarDays,
    items: [
      { href: '/calendar', label: 'יומן', icon: CalendarDays, keywords: 'יומן פגישות היום' },
      { href: '/meetings', label: 'פגישות', icon: CalendarDays, keywords: 'סיכומי פגישות החלטות' },
      { href: '/whatsapp', label: 'וואטסאפ', icon: CalendarDays, keywords: 'וואטסאפ פניות' },
      { href: '/inbox', label: 'מיילים', icon: CalendarDays, keywords: 'מיילים תיבה' },
    ],
  },
  {
    id: 'team',
    title: 'צוות ובוטים',
    label: 'צוות ובוטים',
    href: '/bots',
    icon: Users,
    items: [
      { href: '/tasks', label: 'משימות', icon: Users, keywords: 'משימות צוות' },
      { href: '/bots', label: 'בוטים', icon: Users, keywords: 'בוטים פעילים' },
      { href: '/approvals', label: 'תור אישורים', icon: Users, keywords: 'אישורים ממתינים' },
    ],
  },
  {
    id: 'ask',
    title: null,
    label: 'שאל את המערכת',
    href: '/ask',
    icon: MessageCircleQuestion,
    items: [{ href: '/ask', label: 'שאל את המערכת', icon: MessageCircleQuestion, keywords: 'שאלה חיפוש' }],
  },
];

export const NAV_TOP = NAV_GROUPS.map((group) => ({
  id: group.id,
  href: group.href,
  label: group.label,
  icon: group.icon,
}));

/** Leaf pages that appear under the seven top items. /tasks is listed once. */
export const NAV_ITEMS: NavItem[] = (() => {
  const seen = new Set<string>();
  const items: NavItem[] = [];
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      if (seen.has(item.href)) continue;
      seen.add(item.href);
      items.push(item);
    }
  }
  return items;
})();

export const NAV_ORDER: string[] = NAV_ITEMS.map((item) => item.href);

export const DIGIT_VIEWS: string[] = digitViewsFor([]);

export function digitViewsFor(off: readonly string[]): string[] {
  return NAV_TOP.map((item) => item.href).filter((href) => !off.includes(href)).slice(0, 7);
}

/** Hidden routes stay searchable, not in the sidebar. */
export const NAV_EXTRA: NavItem[] = [
  { href: '/alerts', label: 'התראות', icon: MessageCircleQuestion, keywords: 'התראות תקועים' },
  { href: '/health', label: 'מדדי בריאות', icon: MessageCircleQuestion, keywords: 'בריאות מדדים' },
  { href: '/setup', label: 'הגדרות', icon: MessageCircleQuestion, keywords: 'הגדרות' },
  { href: '/metrics-definitions', label: 'הגדרות מדדים', icon: MessageCircleQuestion, keywords: 'מדדים נוסחה' },
  { href: '/trends', label: 'מגמות', icon: MessageCircleQuestion, keywords: 'מגמות היסטוריה' },
  { href: '/m', label: 'תדריך לנייד', icon: MessageCircleQuestion, keywords: 'נייד תדריך' },
];

export function groupOf(href: string): NavGroup | undefined {
  return NAV_GROUPS.find((group) => group.href === href || group.items.some((item) => item.href === href));
}

export function activeHref(pathname: string): string | null {
  const clean = (pathname.split(/[?#]/)[0] || '/').replace(/(.)\/+$/, '$1');
  let best: { href: string; len: number } | null = null;
  for (const item of [...NAV_ITEMS, ...NAV_EXTRA]) {
    for (const prefix of [item.href, ...(item.match ?? [])]) {
      if (clean === prefix) {
        if (prefix === item.href) return item.href;
        if (!best || prefix.length + 1 > best.len) best = { href: item.href, len: prefix.length + 1 };
      } else if (prefix !== '/' && clean.startsWith(`${prefix}/`) && (!best || prefix.length > best.len)) {
        best = { href: item.href, len: prefix.length };
      }
    }
  }
  return best?.href ?? null;
}

export function activeTop(pathname: string): string | null {
  const href = activeHref(pathname);
  if (!href) return pathname === '/' ? '/' : null;
  return groupOf(href)?.href ?? href;
}

export function navTooltip(
  href: string,
  mode: 'rail' | 'full',
  off: readonly string[] = [],
): { group: string | null; label: string; digit: number | null } | null {
  for (const group of NAV_GROUPS) {
    const items = group.items.filter((item) => !off.includes(item.href));
    const index = items.findIndex((item) => item.href === href);
    if (index < 0 && group.href !== href) continue;
    const digit = digitViewsFor(off).indexOf(group.href);
    return {
      group: mode === 'rail' && group.title ? group.title : null,
      label: index >= 0 ? items[index].label : group.label,
      digit: digit >= 0 ? digit + 1 : null,
    };
  }
  return null;
}
