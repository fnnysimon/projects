// V3 demo workspace: two workflows and 30 days of usage, generated the same
// way on every load (fixed seed, fixed clock) so the screenshots don't move.
// The shapes follow Sim's usage log; the numbers are made up.

import { MODELS, USD_PER_CREDIT } from "./prices.ts";
import type { Period, UsageRow } from "./usage.ts";

export const DEMO_TODAY = "2026-12-01";
export const DEMO_PERIOD: Period = { start: "2026-11-19", end: "2026-12-19" };
export const DEMO_PLAN = "pro" as const;

export type DemoBlock = {
  id: string;
  name: string;
  kind: "start" | "agent" | "condition" | "tool";
  modelId?: string;
  /** Tokens per call, on average. */
  input?: number;
  output?: number;
  /** Share of runs that reach the block. */
  reach?: number;
};

export type DemoWorkflow = {
  id: string;
  name: string;
  keyMode: "hosted" | "byok";
  /** Runs on a weekday; weekends get 30%. */
  runsPerWeekday: number;
  blocks: DemoBlock[];
};

export const DEMO_WORKFLOWS: DemoWorkflow[] = [
  {
    id: "email-triage",
    name: "Email triage",
    keyMode: "hosted",
    runsPerWeekday: 230,
    blocks: [
      { id: "start", name: "Gmail trigger", kind: "start" },
      { id: "classify", name: "Classify", kind: "agent", modelId: "gemini-3.5-flash-lite", input: 180, output: 35, reach: 1 },
      { id: "urgent", name: "Urgent?", kind: "condition" },
      { id: "summarise", name: "Summarise", kind: "agent", modelId: "gpt-4.1-mini", input: 950, output: 160, reach: 0.2 },
      { id: "crm", name: "Log to CRM", kind: "tool" },
    ],
  },
  {
    id: "support-replies",
    name: "Support replies",
    keyMode: "hosted",
    runsPerWeekday: 28,
    blocks: [
      { id: "start", name: "Webhook", kind: "start" },
      { id: "draft", name: "Draft reply", kind: "agent", modelId: "gpt-5.5", input: 1800, output: 340, reach: 1 },
      { id: "review", name: "Check tone", kind: "agent", modelId: "gpt-4.1-mini", input: 600, output: 40, reach: 1 },
      { id: "send", name: "Send to Zendesk", kind: "tool" },
    ],
  },
];

/** Small deterministic random generator, so every load gives the same data. */
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const price = (id: string) => MODELS.find((m) => m.id === id)!;

/** 30 days of daily rollups before DEMO_TODAY. */
export function demoUsage(): UsageRow[] {
  const rand = seeded(42);
  const rows: UsageRow[] = [];
  const today = new Date(`${DEMO_TODAY}T00:00:00Z`).getTime();
  for (let d = 30; d >= 1; d--) {
    const date = new Date(today - d * 86_400_000);
    const day = date.toISOString().slice(0, 10);
    const weekend = date.getUTCDay() === 0 || date.getUTCDay() === 6;
    for (const wf of DEMO_WORKFLOWS) {
      const runs = Math.round(wf.runsPerWeekday * (weekend ? 0.3 : 1) * (0.85 + rand() * 0.3));
      rows.push({ day, workflowId: wf.id, blockId: null, category: "fixed", inputTokens: 0, outputTokens: 0, costUsd: runs * USD_PER_CREDIT, count: runs });
      for (const b of wf.blocks) {
        if (b.kind !== "agent" || !b.modelId) continue;
        const calls = Math.round(runs * (b.reach ?? 1));
        const inputTokens = Math.round(calls * b.input! * (0.9 + rand() * 0.2));
        const outputTokens = Math.round(calls * b.output! * (0.8 + rand() * 0.4));
        const p = price(b.modelId);
        const modelUsd = (inputTokens * p.input + outputTokens * p.output) / 1_000_000;
        rows.push({
          day,
          workflowId: wf.id,
          blockId: b.id,
          category: wf.keyMode === "hosted" ? "model" : "model_unbilled",
          inputTokens,
          outputTokens,
          costUsd: wf.keyMode === "hosted" ? modelUsd : 0,
          count: calls,
        });
      }
    }
  }
  return rows;
}
