'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { NAV_GROUPS, activeTop } from '@/lib/nav';

export function MrkSidebar({ brand }: { brand: string }) {
  const pathname = usePathname() ?? '/';
  const current = activeTop(pathname);
  return (
    <aside className="mrk-side" aria-label="תפריט ראשי">
      <div className="mrk-brand">{brand}</div>
      <nav>
        {NAV_GROUPS.map((group) => {
          const Icon = group.icon;
          const on = current === group.href;
          return (
            <div key={group.id} className="mrk-side-group">
              <Link href={group.href} className="mrk-side-link" aria-current={on ? 'page' : undefined}>
                <Icon size={18} strokeWidth={1.7} aria-hidden />
                <span>{group.label}</span>
              </Link>
              {on && group.items.length > 1 && (
                <div className="mrk-side-children">
                  {group.items.map((item) => (
                    <Link key={item.href + item.label} href={item.href} aria-current={pathname === item.href ? 'page' : undefined}>
                      {item.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </aside>
  );
}
