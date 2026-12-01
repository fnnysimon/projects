// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { projectPeriod, usageByBlock, usageByWorkflow, type UsageRow } from "./usage.ts";
import { demoUsage, DEMO_PERIOD, DEMO_TODAY } from "./demo-usage.ts";

const close = (a: number, b: number, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} ≈ ${b}`);

const row = (day: string, patch: Partial<UsageRow> = {}): UsageRow => ({
  day,
  workflowId: "wf",
  blockId: null,
  category: "fixed",
  inputTokens: 0,
  outputTokens: 0,
  costUsd: 0.005,
  count: 1,
  ...patch,
});

const period = { start: "2026-11-01", end: "2026-12-01" }; // 30 days

test("projects the period at the rate of the full days so far", () => {
  // 10 days at $1 a day: $10 spent, $30 by the end of a 30-day period.
  const rows = Array.from({ length: 10 }, (_, i) => row(`2026-11-${String(i + 1).padStart(2, "0")}`, { costUsd: 1 }));
  const p = projectPeriod(rows, period, "2026-11-11", 6000);

  close(p.spent.costUsd, 10);
  close(p.projected.costUsd, 30);
  close(p.projected.credits, 6000);
  close(p.planShare, 1);
  assert.equal(p.daysElapsed, 10);
  assert.equal(p.daysTotal, 30);
  assert.equal(p.early, false);
  assert.equal(p.planEndsOnDay, null);
});

test("says on which day the plan runs out at this rate", () => {
  // $2 a day = 400 credits a day: 6,000 credits last 15 days.
  const rows = Array.from({ length: 10 }, (_, i) => row(`2026-11-${String(i + 1).padStart(2, "0")}`, { costUsd: 2 }));
  assert.equal(projectPeriod(rows, period, "2026-11-11", 6000).planEndsOnDay, 15);
});

test("ignores today and days outside the period", () => {
  const rows = [row("2026-10-31", { costUsd: 50 }), row("2026-11-01", { costUsd: 1 }), row("2026-11-03", { costUsd: 50 })];
  const p = projectPeriod(rows, period, "2026-11-03", 6000);

  close(p.spent.costUsd, 1);
  assert.equal(p.daysElapsed, 2);
});

test("flags the first days of a period as early", () => {
  const p = projectPeriod([row("2026-11-01")], period, "2026-11-02", 6000);
  assert.equal(p.early, true);
});

test("counts base fees as runs and adds tokens from model rows", () => {
  const rows = [
    row("2026-11-01", { count: 4, costUsd: 0.02 }),
    row("2026-11-01", { category: "model", blockId: "a", inputTokens: 400, outputTokens: 100, costUsd: 0.001, count: 4 }),
  ];
  const p = projectPeriod(rows, period, "2026-11-02", 6000);

  assert.equal(p.spent.runs, 4);
  assert.equal(p.spent.tokens, 500);
});

test("sums tokens per block over 30 days, own-key tokens included", () => {
  const rows = [
    row("2026-11-01", { category: "model", blockId: "a", inputTokens: 100, outputTokens: 50, costUsd: 0.01, count: 1 }),
    row("2026-11-20", { category: "model_unbilled", blockId: "a", inputTokens: 200, outputTokens: 50, costUsd: 0, count: 1 }),
    row("2026-11-20", { category: "model", blockId: "b", inputTokens: 10, outputTokens: 10, costUsd: 0.001, count: 1 }),
    row("2026-10-15", { category: "model", blockId: "a", inputTokens: 9999, outputTokens: 0, costUsd: 1, count: 1 }), // too old
    row("2026-11-20", { workflowId: "other", category: "model", blockId: "a", inputTokens: 9999, outputTokens: 0, costUsd: 1, count: 1 }),
  ];
  const byBlock = usageByBlock(rows, "wf", "2026-12-01");

  assert.equal(byBlock.get("a")?.tokens, 400);
  assert.equal(byBlock.get("a")?.calls, 2);
  close(byBlock.get("a")!.credits, 2);
  assert.equal(byBlock.get("b")?.tokens, 20);
});

test("the workflow total includes the base fees", () => {
  const rows = [row("2026-11-20", { count: 10, costUsd: 0.05 }), row("2026-11-20", { category: "model", blockId: "a", costUsd: 0.01, inputTokens: 5, outputTokens: 5 })];
  const total = usageByWorkflow(rows, "wf", "2026-12-01");

  close(total.costUsd, 0.06);
  assert.equal(total.runs, 10);
  assert.equal(total.tokens, 10);
});

test("the demo workspace is stable and goes over the Pro plan", () => {
  const a = projectPeriod(demoUsage(), DEMO_PERIOD, DEMO_TODAY, 6000);
  const b = projectPeriod(demoUsage(), DEMO_PERIOD, DEMO_TODAY, 6000);

  assert.deepEqual(a, b);
  assert.equal(a.daysElapsed, 12);
  assert.ok(a.planShare > 1);
});
