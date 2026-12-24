import { readMondaySnapshot } from '@/lib/monday-snapshot';
import { readFinanceSnapshot, readTimelessSnapshot, readWhatsappSnapshot } from '@/lib/management-snapshots';
import { projectsView } from '@/lib/sales-projects';
import { moneyLabel } from '@/lib/money-screens';
import { Attention, Details, Kpi, KpiRow, Missing, Screen } from '@/components/mrk/Screen';
import { SourceFreshness } from '@/components/mrk/SourceFreshness';

export const dynamic = 'force-dynamic';

export default function ProjectsPage() {
  const view = projectsView({
    costs: readFinanceSnapshot()?.projectCosts,
    monday: readMondaySnapshot(),
    timeless: readTimelessSnapshot(),
    whatsapp: readWhatsappSnapshot(),
  });
  return (
    <Screen title="פרויקטים" summary="פרויקטים לפי שלב וסכום. קישור לפגישה, לפנייה או למשימה מסומן כהתאמה משוערת.">
      <SourceFreshness ids={['finance', 'monday', 'timeless', 'whatsapp']} />
      <KpiRow>
        <Kpi label="פרויקטים" value={view.projects.length.toLocaleString('he-IL')} compare="בביצוע" />
        <Kpi label="שלבים" value={view.stages.length.toLocaleString('he-IL')} compare="לפי לוח ההסכמים" />
      </KpiRow>
      <Attention items={view.projects.slice(0, 3).map((project) => ({ title: project.name, reason: project.stage }))} />
      {view.projects.length === 0 && <Missing text="אין עדיין פרויקטים בקובץ ההסכמים. אין מזהה פרויקט משותף בין המקורות." />}
      <Details>
        {view.projects.map((project) => (
          <section key={project.id} className="mrk-card" style={{ marginBottom: 12 }}>
            <h2>
              {project.name} · {project.stage}
            </h2>
            <p className="mrk-empty">{moneyLabel(project.value)}</p>
            {[...project.meetings, ...project.whatsapp, ...project.tasks].slice(0, 6).map((item) => (
              <p key={item} className="mrk-empty">
                {item} · התאמה משוערת
              </p>
            ))}
          </section>
        ))}
      </Details>
    </Screen>
  );
}
