'use client';

import Link from 'next/link';
import { Bell, Search } from 'lucide-react';
import { PageHelp } from '@/components/PageHelp';
import type { HelpMode } from '@/lib/page-help';

export function openPalette() {
  window.dispatchEvent(new CustomEvent('glados:palette'));
}

export function MrkTopbar({ alertCount, filming, modes }: { alertCount: number; filming: boolean; modes: Record<string, HelpMode> }) {
  return (
    <header className="mrk-top">
      <button type="button" className="mrk-search" onClick={openPalette}>
        <Search size={16} strokeWidth={1.7} aria-hidden />
        <span>חיפוש עמוד, לקוח או פרויקט</span>
      </button>
      <div className="mrk-top-actions">
        <PageHelp filming={filming} modes={modes} />
        <Link href="/alerts" className="mrk-bell" aria-label={alertCount > 0 ? `${alertCount} התראות` : 'התראות'}>
          <Bell size={18} strokeWidth={1.7} aria-hidden />
          {alertCount > 0 && <span className="mrk-badge">{alertCount > 99 ? '99+' : alertCount.toLocaleString('he-IL')}</span>}
        </Link>
        <Link href="/setup" className="mrk-quiet">
          הגדרות
        </Link>
      </div>
    </header>
  );
}
