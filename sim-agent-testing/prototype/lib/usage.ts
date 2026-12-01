// V3: read what agents really used, and project the billing period from it.
// The rows mirror Sim's usage log: one row per model call or base fee, with its
// cost, tokens and workflow. Here they are rolled up per day, as an hourly or
// daily rollup would be. Everything is pure, so it is tested in usage.test.ts.

import { CREDITS_PER_USD } from "./prices.ts";

export type UsageCategory = "fixed" | "model" | "model_unbilled";

export type UsageRow = {
  /** Day of the rollup, ISO date (YYYY-MM-DD). */
  day: string;
  workflowId: string;
  /** The block that made the model call. Sim's usage log doesn't store it yet. */
  blockId: string | null;
  /** fixed = base fee, model = hosted model, model_unbilled = your own key (cost 0 on Sim). */
  category: UsageCategory;
  inputTokens: number;
  outputTokens: number;
  /** What Sim billed, in USD. */
  costUsd: number;
  /** Runs (fixed rows) or model calls (model rows) in that day. */
  count: number;
};

export type Period = { start: string; end: string };

export type Totals = { costUsd: number; credits: number; tokens: number; runs: number };

const DAY_MS = 86_400_000;
const time = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00Z`).getTime();

function sum(rows: UsageRow[]): Totals {
  let costUsd = 0;
  let tokens = 0;
  let runs = 0;
  for (const r of rows) {
    costUsd += r.costUsd;
    tokens += r.inputTokens + r.outputTokens;
    if (r.category === "fixed") runs += r.count;
  }
  return { costUsd, credits: costUsd * CREDITS_PER_USD, tokens, runs };
}

/** Rows from `from` (included) to `to` (excluded), both ISO dates. */
const between = (rows: UsageRow[], from: number, to: number) =>
  rows.filter((r) => time(r.day) >= from && time(r.day) < to);

export type Projection = {
  spent: Totals;
  projected: Totals;
  /** Projected credits over the plan's credits: 1.28 means 128% of the plan. */
  planShare: number;
  daysElapsed: number;
  daysTotal: number;
  /** Fewer than 3 full days: the rate isn't settled yet. */
  early: boolean;
  /** Day of the period (0-based) when the plan's credits run out at this rate, or null if they last. */
  planEndsOnDay: number | null;
};

/**
 * Spend so far in the billing period, and where it lands at this rate.
 * `today` is the current day: only full days before it count, so the figure
 * changes once a day.
 */
export function projectPeriod(rows: UsageRow[], period: Period, today: string, planCredits: number): Projection {
  const start = time(period.start);
  const end = time(period.end);
  const now = Math.min(Math.max(time(today), start), end);
  const daysTotal = Math.round((end - start) / DAY_MS);
  const daysElapsed = Math.round((now - start) / DAY_MS);

  const spent = sum(between(rows, start, now));
  const scale = daysElapsed > 0 ? daysTotal / daysElapsed : 0;
  const projected: Totals = {
    costUsd: spent.costUsd * scale,
    credits: spent.credits * scale,
    tokens: spent.tokens * scale,
    runs: spent.runs * scale,
  };

  return {
    spent,
    projected,
    planShare: planCredits > 0 ? projected.credits / planCredits : 0,
    daysElapsed,
    daysTotal,
    early: daysElapsed < 3,
    planEndsOnDay:
      projected.credits > planCredits && spent.credits > 0
        ? Math.floor((planCredits / spent.credits) * daysElapsed)
        : null,
  };
}

export type BlockUsage = Totals & { calls: number };

/** Tokens, cost and calls per block over the last `days` full days. */
export function usageByBlock(rows: UsageRow[], workflowId: string, today: string, days = 30): Map<string, BlockUsage> {
  const to = time(today);
  const out = new Map<string, BlockUsage>();
  for (const r of between(rows, to - days * DAY_MS, to)) {
    if (r.workflowId !== workflowId || !r.blockId || r.category === "fixed") continue;
    const u = out.get(r.blockId) ?? { costUsd: 0, credits: 0, tokens: 0, runs: 0, calls: 0 };
    u.costUsd += r.costUsd;
    u.credits += r.costUsd * CREDITS_PER_USD;
    u.tokens += r.inputTokens + r.outputTokens;
    u.calls += r.count;
    out.set(r.blockId, u);
  }
  return out;
}

/** The whole workflow over the last `days` full days, base fees included. */
export function usageByWorkflow(rows: UsageRow[], workflowId: string, today: string, days = 30): Totals {
  const to = time(today);
  return sum(between(rows, to - days * DAY_MS, to).filter((r) => r.workflowId === workflowId));
}
