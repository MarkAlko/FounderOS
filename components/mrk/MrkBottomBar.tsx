'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV_TOP, activeTop } from '@/lib/nav';

const MOBILE = NAV_TOP.slice(0, 5);

export function MrkBottomBar() {
  const pathname = usePathname() ?? '/';
  const current = activeTop(pathname);
  return (
    <nav className="mrk-bottom" aria-label="תפריט נייד">
      {MOBILE.map((item) => {
        const Icon = item.icon;
        const on = current === item.href;
        return (
          <Link key={item.id} href={item.href} aria-current={on ? 'page' : undefined}>
            <Icon size={18} strokeWidth={1.7} aria-hidden />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
