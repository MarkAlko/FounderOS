import { METRIC_DEFINITIONS } from '@/lib/metrics/definitions';
import { Screen } from '@/components/mrk/Screen';

export const dynamic = 'force-dynamic';

export default function Page() {
  return (
    <Screen title="הגדרות מדדים" summary="לכל מדד יש שם, נוסחה, וסף. המסכים קוראים רק מכאן.">
      <div className="mrk-card">
        <table className="mrk-table">
          <thead>
            <tr>
              <th>מדד</th>
              <th>נוסחה</th>
              <th>סף</th>
            </tr>
          </thead>
          <tbody>
            {METRIC_DEFINITIONS.map((metric) => (
              <tr key={metric.name}>
                <td>{metric.label}</td>
                <td>{metric.formula}</td>
                <td>{metric.thresholds.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Screen>
  );
}
