import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import './mrk.css';
import { computeAlerts, loadSnapshots } from '@/lib/health';
import { BRAND } from '@/lib/brand';
import { MrkSidebar } from '@/components/mrk/MrkSidebar';
import { MrkTopbar } from '@/components/mrk/MrkTopbar';
import { MrkBottomBar } from '@/components/mrk/MrkBottomBar';
import { CommandPalette } from '@/components/CommandPalette';
import { ACTION_COMMANDS, viewCommands, type Command } from '@/lib/palette';
import { readMondaySnapshot } from '@/lib/monday-snapshot';
import { readFinanceSnapshot } from '@/lib/management-snapshots';
import { displayName, redactPii } from '@/lib/pii';
import { APPEARANCE_INIT_SCRIPT, htmlAttributes } from '@/lib/appearance';
import { getAppearance } from '@/lib/appearance-server';
import { getModulesOff } from '@/lib/modules-server';
import { ModuleGate } from '@/components/ModuleGate';
import { AppearanceSync } from '@/components/AppearanceSync';
import { SIDEBAR_INIT_SCRIPT } from '@/lib/sidebar';
import { ToastProvider } from '@/components/ui/Toast';
import { ShellColumn, ShellOnly } from '@/components/ShellGate';
import { NavProgress } from '@/components/NavProgress';
import { Suspense } from 'react';
import { LegacySlab } from '@/components/legacy/LegacySlab';
import { DemoBanner } from '@/components/DemoBanner';
import { filmingMode } from '@/lib/paths';
import { anySnapshotPresent } from '@/lib/monday-snapshot';
import { helpModes } from '@/lib/live-reads';

// Console two-voice type system (2026-08-20, docs/DESIGN-CONSOLE.md): Geist
// leads — every heading, body line, numeral, and nav item — while Geist Mono
// does the quiet system work: ids, timestamps, code surfaces. Tabular figures
// are forced in globals.css so number columns stay aligned.
const fontGeist = localFont({
  src: './fonts/Geist[wght].ttf',
  weight: '100 900',
  variable: '--font-sans',
});
const fontGeistMono = localFont({
  src: './fonts/GeistMono[wght].ttf',
  weight: '100 900',
  variable: '--font-mono',
});
// Bennett Legacy lettering (FounderOS ui merge SPEC §2.5, O6): JetBrains Mono
// for everything, bundled from app/fonts (OFL, app/fonts/OFL-JetBrainsMono.txt),
// so no font request leaves the machine. Only data-ui='legacy' reads it (L0 block).
const fontJetBrainsMono = localFont({
  src: './fonts/JetBrainsMono[wght].woff2',
  weight: '100 800',
  variable: '--l-font-jb',
  display: 'swap',
  // GladOS and Classic never use it, so it is fetched only when a Legacy page asks for it.
  preload: false,
});
const fontHeebo = localFont({
  src: './fonts/Heebo.ttf',
  weight: '100 900',
  variable: '--font-heebo',
  display: 'swap',
});

// /_not-found is rendered through this layout. The demo disk is absent during
// `next build`, so the shell must be rendered on request, not prerendered.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: BRAND.title,
  description: 'Personal operating system and AI agent command center',
};

async function buildCommands(off: string[]): Promise<Command[]> {
  const views = viewCommands()
    .filter((c) => !c.href || !off.includes(c.href))
    .map((command) => ({ ...command, hint: 'עמוד' }));
  const monday = readMondaySnapshot();
  const finance = readFinanceSnapshot();
  const clients: Command[] = [];
  const seen = new Set<string>();
  for (const quote of monday?.quotes ?? []) {
    const name = displayName(quote.client, '').trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    clients.push({ id: `client-${name}`, label: name, keywords: `לקוח ${name}`, href: '/quotes', hint: 'לקוח' });
  }
  for (const lead of monday?.leads ?? []) {
    const name = displayName(lead.name, '').trim();
    if (!name || seen.has(name)) continue;
    seen.add(name);
    clients.push({ id: `lead-${lead.id}`, label: name, keywords: `לקוח ליד ${name}`, href: '/funnel', hint: 'לקוח' });
  }
  const projects: Command[] = (finance?.projectCosts?.projects ?? []).map((project) => ({
    id: `project-${project.id}`,
    label: displayName(project.project || project.client || '', 'פרויקט'),
    keywords: `פרויקט ${project.project ?? ''} ${project.client ?? ''}`,
    href: '/projects',
    hint: 'פרויקט',
  }));
  return [...views, ...ACTION_COMMANDS, ...clients, ...projects];
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const appearance = await getAppearance();
  // The shell renders its GladOS look from the first byte when the cookie says
  // so (S00 §5.5); after hydration each shell piece follows html[data-ui] live.
  const ui = appearance.ui;
  // Settings → Modules: switched-off views leave the sidebar, palette and digit keys (lib/modules.ts).
  const off = getModulesOff();
  const filming = filmingMode();
  return (
    // Style, accent and mode come from the glados-appearance cookie, so the
    // server already renders the right attributes (SPEC S00 FR-2, lib/appearance.ts).
    <html lang="he" dir="rtl" data-mrk="1" data-demo={filming ? '1' : undefined} className={`${fontHeebo.variable} ${fontGeist.variable} ${fontGeistMono.variable} ${fontJetBrainsMono.variable}`} {...htmlAttributes(appearance)} suppressHydrationWarning>
      <head>
        {/* Before first paint: resolve System mode, ?mode=, the Classic theme from
            storage and the one-time migration, so there is no flash (lib/appearance.ts). */}
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_INIT_SCRIPT }} />
        {/* Apply the sidebar width and canvas flag before first paint (lib/sidebar.ts). */}
        <script dangerouslySetInnerHTML={{ __html: SIDEBAR_INIT_SCRIPT }} />
      </head>
      <body>
        {/* Re-applies this browser's theme and mode after a refresh rewrites <html> (components/AppearanceSync.tsx). */}
        <AppearanceSync server={Object.values(htmlAttributes(appearance)).join(' ')} />
        {/* One toast stack for the whole app (SPEC X2): any client component calls useToast(). */}
        <ToastProvider>
          {/* Bare routes (/login, lib/bare-routes.ts) render without the shell:
              ShellOnly drops the chrome and ShellColumn the shell margins. */}
          <ShellOnly>
            <MrkSidebar brand={BRAND.name} />
          </ShellOnly>
          {/* os-shell yields to the Wizard dock: the panel sets --conductor-w
              and the whole content column glides left instead of being covered.
              Its left margin is --sidebar-w (app/globals.css, S09 block). */}
          <ShellColumn className="os-shell mrk-shell flex min-h-screen min-w-0 flex-col">
            {filming && !anySnapshotPresent() && <DemoBanner locale="he" />}
            <ShellOnly>
              <MrkTopbar alertCount={computeAlerts(loadSnapshots(), new Date()).length} filming={filming} modes={helpModes()} />
              {/* Click feedback until the next page commits (perf; components/NavProgress.tsx). */}
              <Suspense fallback={null}>
                <NavProgress />
              </Suspense>
            </ShellOnly>
            <main className="mrk-main min-w-0 flex-1 px-8 pb-16 pt-7 wide:px-10 ultra:px-12">
              {/* Width tiers: 1280 on laptops · 1760 on large monitors ·
                  full-bleed on 32"/ultrawide. See tailwind screens wide/ultra. */}
              <div className="mx-auto max-w-[1280px] wide:max-w-[1760px] ultra:max-w-none">
                {/* Bennett Legacy: every page body on one slab, except full-height workspaces (components/legacy/LegacySlab.tsx). */}
                <LegacySlab ui={ui}>
                  <ModuleGate off={off} ui={ui}>
                    {children}
                  </ModuleGate>
                </LegacySlab>
              </div>
            </main>
          </ShellColumn>
          <ShellOnly>
            <CommandPalette commands={await buildCommands(off)} ui={ui} off={off} />
            <MrkBottomBar />
          </ShellOnly>
        </ToastProvider>
      </body>
    </html>
  );
}
