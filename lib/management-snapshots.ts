/**
 * Read-only Timeless, WhatsApp, SUMIT, and finance snapshots.
 * A relay POSTs JSON. The screens read the files. Nothing is sent back.
 * Files sit next to monday-snapshot.json and must not be committed.
 */
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { snapshotHasSensitiveKey } from '@/lib/bots-snapshot';
import { mondaySnapshotDir, snapshotFilePresent, snapshotReadDir } from '@/lib/monday-snapshot';
import { textHasPii } from '@/lib/pii';

const short = z.string().max(155);
const id = z.string().min(1).max(64);
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const isoTs = z.string().datetime({ offset: true });
const money = z.number().finite();
const errorEntry = z.object({ source: short, reason: short }).strict();

export const TimelessSnapshotSchema = z
  .object({
    generatedAt: short,
    source: short,
    windowDays: z.literal(30),
    windowStart: isoDate,
    meetings: z
      .array(
        z
          .object({
            id,
            date: isoDate,
            title: short,
            clientOrProject: short,
            kind: z.enum(['meeting', 'phone_call']),
            decisions: z.array(short).max(6),
            actionItems: z
              .array(
                z
                  .object({
                    task: short,
                    owner: short.nullable(),
                    dueDate: short.nullable(),
                  })
                  .strict(),
              )
              .max(6),
          })
          .strict(),
      )
      .max(200),
    errors: z.array(errorEntry),
  })
  .strict();

export const WhatsappSnapshotSchema = z
  .object({
    generatedAt: short,
    windowDays: z.literal(14),
    windowStart: isoDate,
    sourceBots: z.array(short).max(10),
    items: z
      .array(
        z
          .object({
            id,
            date: isoDate,
            clientOrProject: short,
            summary: short,
            status: z.enum(['open', 'closed']),
            sourceBot: short,
          })
          .strict(),
      )
      .max(300),
    errors: z.array(errorEntry),
  })
  .strict();

export const SUMIT_COMPANIES = ['מ.ר.ק ביצוע', 'סופרווד ישראל', 'דגל העתיד'] as const;

export const SumitSnapshotSchema = z
  .object({
    generatedAt: short,
    windowDays: z.literal(60),
    windowStart: isoDate,
    source: short,
    quotes: z
      .array(
        z
          .object({
            id,
            company: z.enum(SUMIT_COMPANIES),
            clientName: short,
            project: short,
            amountBeforeVat: z.number().nonnegative().nullable(),
            status: z.enum(['draft', 'sent', 'approved']),
            date: isoDate,
            quoteNumber: short.nullable(),
            sourceBot: short,
            note: short.optional(),
          })
          .strict(),
      )
      .max(500),
    errors: z.array(errorEntry),
  })
  .strict();

export const BankBalancesSchema = z
  .object({
    generatedAt: isoTs,
    accounts: z.array(
      z
        .object({
          accountLabel: short,
          source: z.enum(['airwallex', 'monday-bank-board']),
          currency: z.string().length(3),
          balance: money,
          available: money.nullable(),
          asOf: isoDate,
          note: short.nullable(),
        })
        .strict(),
    ),
    totalsByCurrency: z.record(z.string().length(3), money),
    sources: z.array(
      z
        .object({
          source: short,
          status: z.enum(['ok', 'failed', 'no-balance-rows']),
          note: short.nullable(),
        })
        .strict(),
    ),
  })
  .strict();

const ReceivableSchema = z
  .object({
    id,
    company: short.nullable(),
    client: short.nullable(),
    project: short.nullable(),
    amount: money.nullable(),
    issueDate: isoDate.nullable(),
    dueDate: isoDate.nullable(),
    status: z.enum(['open', 'lost']),
    daysOverdue: z.number().int().nullable(),
    daysSinceIssue: z.number().int().nullable(),
    lastUpdate: isoDate.nullable(),
    onInvoiceBoard: z.boolean(),
  })
  .strict();

export const ReceivablesSchema = z
  .object({
    generatedAt: isoTs,
    asOf: isoDate,
    items: z.array(ReceivableSchema),
    lostItems: z.array(ReceivableSchema),
    summary: z
      .object({
        openCount: z.number().int(),
        openWithAmount: z.number().int(),
        openAmountTotal: money,
        lostCount: z.number().int(),
        lostWithAmount: z.number().int(),
        lostAmountTotal: money,
      })
      .strict(),
    notes: z.array(short),
  })
  .strict();

export const PaymentHistorySchema = z
  .object({
    generatedAt: isoTs,
    windowFrom: isoDate,
    windowTo: isoDate,
    clients: z.array(
      z
        .object({
          client: short.nullable(),
          paidCount: z.number().int(),
          avgDaysToPay: z.number(),
          medianDaysToPay: z.number().int(),
          totalPaid: money,
          lastPaidDate: isoDate,
        })
        .strict(),
    ),
    overall: z
      .object({
        paidCount: z.number().int(),
        avgDaysToPay: z.number().nullable(),
        clients: z.number().int(),
      })
      .strict(),
    notes: z.array(short),
  })
  .strict();

export const ProjectCostsSchema = z
  .object({
    generatedAt: isoTs,
    projects: z.array(
      z
        .object({
          id,
          project: short.nullable(),
          client: short.nullable(),
          stage: short,
          quotedAmount: money.nullable(),
          quotedAmountSource: short.nullable(),
          recordedExpenses: money.nullable(),
          openChangeOrders: money.nullable(),
          updatedAt: isoDate.nullable(),
        })
        .strict(),
    ),
    missing: z.object({ recordedExpenses: short, openChangeOrders: short, company: short }).strict(),
    notes: z.array(short),
  })
  .strict();

export const OutflowsSchema = z
  .object({
    generatedAt: isoTs,
    items: z.array(
      z
        .object({
          name: short,
          category: z.enum(['supplier-or-subcontractor', 'payroll', 'tax', 'loan', 'fixed']),
          amount: money.nullable(),
          date: isoDate.nullable(),
          status: z.enum(['planned', 'paid']),
          source: z.enum(['monday-supplier-payments', 'monday-bank-board']),
          recurring: z.boolean(),
        })
        .strict(),
    ),
    summary: z
      .object({
        plannedCount: z.number().int(),
        plannedTotal: money,
        payrollMonths: z.number().int(),
      })
      .strict(),
    notes: z.array(short),
  })
  .strict();

export const CampaignsSnapshotSchema = z
  .object({
    generatedAt: isoTs,
    source: short,
    campaigns: z
      .array(
        z
          .object({
            id,
            name: short,
            platform: z.enum(['meta', 'google', 'tiktok', 'other']),
            company: z.enum(['מ.ר.ק ביצוע', 'סופרווד ישראל', 'דגל העתיד', 'other']),
            status: short,
            startDate: isoDate.nullable(),
            endDate: isoDate.nullable(),
            budget: money.nullable(),
            spend: money,
            impressions: z.number().int().nonnegative(),
            clicks: z.number().int().nonnegative(),
            leads: z.number().int().nonnegative(),
            costPerLead: money.nullable(),
            wonDeals: z.number().int().nonnegative().nullable(),
            revenue: money.nullable(),
            updatedAt: isoTs,
            source: short,
          })
          .strict(),
      )
      .max(5000),
  })
  .strict();

export type CampaignsSnapshot = z.infer<typeof CampaignsSnapshotSchema>;

export const FinanceIngestSchema = z
  .object({
    bankBalances: BankBalancesSchema.optional(),
    receivables: ReceivablesSchema.optional(),
    paymentHistory: PaymentHistorySchema.optional(),
    projectCosts: ProjectCostsSchema.optional(),
    outflows: OutflowsSchema.optional(),
  })
  .strict();

export type TimelessSnapshot = z.infer<typeof TimelessSnapshotSchema>;
export type WhatsappSnapshot = z.infer<typeof WhatsappSnapshotSchema>;
export type SumitSnapshot = z.infer<typeof SumitSnapshotSchema>;
export type BankBalances = z.infer<typeof BankBalancesSchema>;
export type Receivables = z.infer<typeof ReceivablesSchema>;
export type PaymentHistory = z.infer<typeof PaymentHistorySchema>;
export type ProjectCosts = z.infer<typeof ProjectCostsSchema>;
export type Outflows = z.infer<typeof OutflowsSchema>;
export type FinanceIngest = z.infer<typeof FinanceIngestSchema>;
export type FinanceSnapshot = FinanceIngest;

const PART_FILES = {
  bankBalances: 'bank-balances.json',
  receivables: 'receivables.json',
  paymentHistory: 'payment-history.json',
  projectCosts: 'project-costs.json',
  outflows: 'outflows.json',
} as const;

type Cache<T> = { key: string; data: T | null } | null;

function atomicWrite(filename: string, data: unknown): void {
  const dir = mondaySnapshotDir();
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, filename);
  const tmp = path.join(dir, `.${filename}.${process.pid}.${Date.now()}.tmp`);
  fs.writeFileSync(tmp, JSON.stringify(data), { mode: 0o600 });
  fs.chmodSync(tmp, 0o600);
  try {
    fs.renameSync(tmp, dest);
  } catch (err) {
    fs.rmSync(tmp, { force: true });
    throw err;
  }
}

function store<T>(filename: string, flag: string, schema: z.ZodType<T>) {
  let cached: Cache<T> = null;
  const file = () => path.join(mondaySnapshotDir(), filename);
  const readFile = () => path.join(snapshotReadDir(), filename);
  const enabled = (env: Record<string, string | undefined> = process.env) => env[flag] === '1' || env.MONDAY_SNAPSHOT === '1' || snapshotFilePresent(filename);
  return {
    path: file,
    enabled,
    write(data: T) {
      atomicWrite(filename, data);
      try {
        const dest = file();
        const stat = fs.statSync(dest);
        cached = { key: `${dest}:${stat.mtimeMs}:${stat.size}`, data };
      } catch {
        cached = null;
      }
    },
    read(): T | null {
      if (!enabled()) return null;
      const dest = readFile();
      try {
        const stat = fs.statSync(dest);
        const key = `${dest}:${stat.mtimeMs}:${stat.size}`;
        if (cached?.key === key) return cached.data;
        const json = JSON.parse(fs.readFileSync(dest, 'utf8')) as unknown;
        if (snapshotHasSensitiveKey(json) || snapshotHasPiiValue(json)) {
          cached = { key, data: null };
          return null;
        }
        const parsed = schema.safeParse(json);
        const data = parsed.success ? parsed.data : null;
        cached = { key, data };
        return data;
      } catch {
        return null;
      }
    },
  };
}

const timelessStore = store('timeless-snapshot.json', 'TIMELESS_SNAPSHOT', TimelessSnapshotSchema);
const whatsappStore = store('whatsapp-snapshot.json', 'WHATSAPP_SNAPSHOT', WhatsappSnapshotSchema);
const sumitStore = store('sumit-snapshot.json', 'SUMIT_SNAPSHOT', SumitSnapshotSchema);
const campaignsStore = store('campaigns-snapshot.json', 'CAMPAIGNS_SNAPSHOT', CampaignsSnapshotSchema);

export const timelessSnapshotPath = timelessStore.path;
export const timelessSnapshotEnabled = timelessStore.enabled;
export const writeTimelessSnapshot = timelessStore.write;
export const readTimelessSnapshot = timelessStore.read;

export const whatsappSnapshotPath = whatsappStore.path;
export const whatsappSnapshotEnabled = whatsappStore.enabled;
export const writeWhatsappSnapshot = whatsappStore.write;
export const readWhatsappSnapshot = whatsappStore.read;

export const sumitSnapshotPath = sumitStore.path;
export const sumitSnapshotEnabled = sumitStore.enabled;
export const writeSumitSnapshot = sumitStore.write;
export const readSumitSnapshot = sumitStore.read;

export const campaignsSnapshotPath = campaignsStore.path;
export const campaignsSnapshotEnabled = campaignsStore.enabled;
export const writeCampaignsSnapshot = campaignsStore.write;
export const readCampaignsSnapshot = campaignsStore.read;

export function financeSnapshotEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.FINANCE_SNAPSHOT === '1' || env.MONDAY_SNAPSHOT === '1' || snapshotFilePresent('finance-snapshot.json') || snapshotFilePresent('bank-balances.json') || snapshotFilePresent('receivables.json');
}

export function financeSnapshotPath(): string {
  return path.join(mondaySnapshotDir(), 'finance-snapshot.json');
}

function financeReadPath(): string {
  return path.join(snapshotReadDir(), 'finance-snapshot.json');
}

function readJson(file: string): unknown | null {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as unknown;
  } catch {
    return null;
  }
}

export function readFinanceSnapshot(): FinanceSnapshot | null {
  if (!financeSnapshotEnabled()) return null;
  const unified = readJson(financeReadPath());
  if (unified && typeof unified === 'object' && !snapshotHasSensitiveKey(unified) && !snapshotHasPiiValue(unified)) {
    const parsed = FinanceIngestSchema.safeParse(unified);
    if (parsed.success) return parsed.data;
  }
  const assembled: FinanceSnapshot = {};
  const dir = snapshotReadDir();
  const parts: [keyof typeof PART_FILES, z.ZodType][] = [
    ['bankBalances', BankBalancesSchema],
    ['receivables', ReceivablesSchema],
    ['paymentHistory', PaymentHistorySchema],
    ['projectCosts', ProjectCostsSchema],
    ['outflows', OutflowsSchema],
  ];
  for (const [key, schema] of parts) {
    const json = readJson(path.join(dir, PART_FILES[key]));
    if (!json || snapshotHasSensitiveKey(json) || snapshotHasPiiValue(json)) continue;
    const parsed = schema.safeParse(json);
    if (parsed.success) (assembled as Record<string, unknown>)[key] = parsed.data;
  }
  return Object.keys(assembled).length ? assembled : null;
}

/** Partial ingest merges with the file already on disk. */
export function writeFinanceSnapshot(incoming: FinanceIngest): FinanceSnapshot {
  const previous = (() => {
    const json = readJson(financeSnapshotPath());
    const parsed = FinanceIngestSchema.safeParse(json);
    return parsed.success ? parsed.data : {};
  })();
  const next: FinanceSnapshot = { ...previous, ...incoming };
  atomicWrite('finance-snapshot.json', next);
  if (next.bankBalances) atomicWrite(PART_FILES.bankBalances, next.bankBalances);
  if (next.receivables) atomicWrite(PART_FILES.receivables, next.receivables);
  if (next.paymentHistory) atomicWrite(PART_FILES.paymentHistory, next.paymentHistory);
  if (next.projectCosts) atomicWrite(PART_FILES.projectCosts, next.projectCosts);
  if (next.outflows) atomicWrite(PART_FILES.outflows, next.outflows);
  return next;
}

const PII_SKIP_KEYS = new Set(['id', 'quoteNumber', 'currency', 'generatedAt', 'windowStart', 'asOf', 'date', 'issueDate', 'dueDate', 'lastUpdate', 'updatedAt', 'windowFrom', 'windowTo', 'lastPaidDate']);

/** Refuse stored phones, emails, id numbers, and IBANs. Ids and dates are left alone. */
export function snapshotHasPiiValue(value: unknown, key = ''): boolean {
  if (typeof value === 'string') {
    if (PII_SKIP_KEYS.has(key)) return false;
    return textHasPii(value);
  }
  if (Array.isArray(value)) return value.some((child) => snapshotHasPiiValue(child, key));
  if (!value || typeof value !== 'object') return false;
  return Object.entries(value as Record<string, unknown>).some(([childKey, child]) => snapshotHasPiiValue(child, childKey));
}
