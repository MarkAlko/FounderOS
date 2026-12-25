import fs from 'node:fs';
import path from 'node:path';
import { mondaySnapshotDir, snapshotReadDir } from '@/lib/monday-snapshot';
import { jerusalemDay } from '@/lib/snapshot-copy';
import { mrkHomeModel } from '@/lib/mrk-home';

export type DailyMetrics = {
  date: string;
  cash: string | null;
  collect: string | null;
  quotes: string | null;
  projects: string | null;
  alerts: number;
};

export function historyDir(): string {
  return path.join(mondaySnapshotDir(), 'history');
}

/** Store one small KPI record for the Jerusalem day. Safe to call after every ingest. */
export function recordDailyMetrics(now = new Date()): DailyMetrics {
  const model = mrkHomeModel(now);
  const record: DailyMetrics = {
    date: jerusalemDay(now),
    cash: model.cash,
    collect: model.collect,
    quotes: model.quotes,
    projects: model.projects,
    alerts: model.waiting.length,
  };
  const dir = historyDir();
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, `${record.date}.json`);
  const tmp = path.join(dir, `.${record.date}.${process.pid}.tmp`);
  fs.writeFileSync(tmp, JSON.stringify(record), { mode: 0o600 });
  fs.renameSync(tmp, dest);
  return record;
}

export function readHistory(days: number, now = new Date()): DailyMetrics[] {
  const dir = path.join(snapshotReadDir(), 'history');
  const end = jerusalemDay(now);
  const rows: DailyMetrics[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = new Date(Date.parse(`${end}T12:00:00Z`) - i * 86_400_000).toISOString().slice(0, 10);
    try {
      const parsed = JSON.parse(fs.readFileSync(path.join(dir, `${date}.json`), 'utf8')) as DailyMetrics;
      if (parsed?.date) rows.push(parsed);
    } catch {
      // A missing day is a gap, not a made-up point.
    }
  }
  return rows;
}
