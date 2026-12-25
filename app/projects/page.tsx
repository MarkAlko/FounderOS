import { readMondaySnapshot } from '@/lib/monday-snapshot';
import { readFinanceSnapshot, readTimelessSnapshot, readWhatsappSnapshot } from '@/lib/management-snapshots';
import { projectsView } from '@/lib/sales-projects';
import { Attention, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';
import { Situation } from '@/components/mrk/Situation';
import { InsightBoard } from '@/components/mrk/InsightBoard';
import { projectsInsight } from '@/lib/insights/summaries';
import { formatInsightMoney } from '@/lib/insights/format';

export const dynamic = 'force-dynamic';

export default function ProjectsPage() {
  const view = projectsView({
    costs: readFinanceSnapshot()?.projectCosts,
    monday: readMondaySnapshot(),
    timeless: readTimelessSnapshot(),
    whatsapp: readWhatsappSnapshot(),
  });
  return (
    <Screen title="פרויקטים" summary="מה בביצוע, מה תקוע, ומה כדאי לבדוק קודם.">
      <SourceFreshness ids={['finance', 'monday', 'timeless', 'whatsapp']} />
      <Situation sentences={projectsInsight()} />
      <KpiRow>
        <Kpi label="פרויקטים" value={view.projects.length ? view.projects.length.toLocaleString('he-IL') : 'אין נתון'} meaning="לפי לוח ההסכמים." tone="neutral" />
        <Kpi label="תקועים" value={view.projects.filter((project) => /תקוע/.test(project.stage)).length.toLocaleString('he-IL')} meaning="פרויקט תקוע דורש בדיקה לפני השאר." tone={view.projects.some((project) => /תקוע/.test(project.stage)) ? 'bad' : 'good'} />
      </KpiRow>
      <Attention items={view.projects.filter((project) => /תקוע/.test(project.stage)).slice(0, 3).map((project) => ({ title: project.name, reason: 'הפרויקט מסומן כתקוע' }))} />
      {view.projects.length === 0 && <Missing text="אין עדיין פרויקטים בקובץ ההסכמים. אין מזהה פרויקט משותף בין המקורות." />}
      <InsightBoard
        groups={view.stages.map((stage) => ({
          title: stage,
          items: view.projects
            .filter((project) => project.stage === stage)
            .map((project) => ({
              id: project.id,
              title: project.name,
              why: /תקוע/.test(project.stage) ? 'השלב תקוע, והעבודה לא מתקדמת.' : `הפרויקט בשלב ${project.stage}.`,
              action: /תקוע/.test(project.stage) ? 'לבדוק מה חוסם את הפרויקט' : 'לעבור על המשימות הפתוחות',
              meta: project.value == null ? undefined : formatInsightMoney(project.value),
              timeline: [`שלב נוכחי: ${project.stage}`],
              related: [...project.meetings, ...project.whatsapp, ...project.tasks].slice(0, 6).map((item) => `${item} · התאמה משוערת`),
              source: 'לוח ההסכמים',
            })),
        }))}
      />
    </Screen>
  );
}
