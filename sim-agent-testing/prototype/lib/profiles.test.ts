import { test } from "node:test";
import assert from "node:assert/strict";
import { ALL_MODELS, MOST_USED, OTHER_MODELS, findModel } from "./catalog.ts";
import { estimate, type Workflow } from "./estimate.ts";
import { INDUSTRIES, TEAMS, tierOf, toBlock, typicalFor } from "./profiles.ts";

const team = (id: string) => TEAMS.find((t) => t.id === id)!;

test("the most used models come first and are all offered in Sim", () => {
  assert.equal(MOST_USED.length, 7);
  assert.ok(MOST_USED.every(Boolean));
  assert.equal(MOST_USED.length + OTHER_MODELS.length, ALL_MODELS.length);
  assert.equal(findModel("gemini-2.5-flash-lite"), undefined);
});

test("model size comes from the output price", () => {
  assert.equal(tierOf({ output: 0.5 }), "light");
  assert.equal(tierOf({ output: 2.5 }), "standard");
  assert.equal(tierOf({ output: 20 }), "frontier");
});

test("the measured email profile gives back the step F numbers on a standard model", () => {
  const t = typicalFor(team("email"), findModel("gemini-3.5-flash-lite")!);
  assert.equal(t.promptTokens, 550);
  assert.equal(t.outputTokens, 25);
  assert.deepEqual(t.longAnswer, { tokens: 80, sharePct: 20 });
});

test("a frontier model gets longer answers than a light one, for the same team", () => {
  const light = typicalFor(team("support"), findModel("gpt-6-luna")!);
  const frontier = typicalFor(team("support"), findModel("claude-opus-5-5")!);
  assert.ok(frontier.outputTokens > light.outputTokens);
  assert.ok(frontier.promptTokens > light.promptTokens);
});

test("a value the user changed wins over the typical one", () => {
  const m = findModel("gpt-6-luna")!;
  const b = toBlock({ id: "b1", name: "Agent", modelId: m.id, overrides: { outputTokens: 999 } }, team("sales"), m);
  assert.equal(b.outputTokens, 999);
  assert.equal(b.promptTokens, typicalFor(team("sales"), m).promptTokens);
});

test("V2 blocks are priced from the catalog, not the fallback model", () => {
  const m = findModel("claude-opus-5-5")!;
  const wf: Workflow = {
    blocks: [toBlock({ id: "b1", name: "Agent", modelId: m.id, overrides: {} }, team("email"), m)],
    sampleInputTokens: 0,
    toolCallsPerRun: 0,
    toolUnitUsd: 0,
    monthlyRuns: 1000,
    keyMode: "hosted",
    plan: "pro",
    modelPool: MOST_USED,
  };
  const r = estimate(wf);
  assert.match(r.expected.lines[1].label, /claude-opus-5-5/);
  // 715 in × $4 + (0.8×45 + 0.2×144) out × $20, per 1M tokens
  const usd = (715 * 4 + (0.8 * 45 + 0.2 * 144) * 20) / 1e6;
  assert.ok(Math.abs(r.expected.lines[1].credits - usd * 200) < 1e-9);
  assert.match(r.whatIf[1].label, /gpt-6-luna/);
  const onCheapest = estimate({ ...wf, blocks: wf.blocks.map((b) => ({ ...b, modelId: "gpt-6-luna" })) });
  assert.ok(!onCheapest.whatIf.some((w) => w.label.startsWith("Every block on")));
});

test("the summary warns the budget owner when the figure comes from typical values", () => {
  const m = findModel("gpt-6-luna")!;
  const base: Workflow = {
    blocks: [toBlock({ id: "b1", name: "Agent", modelId: m.id, overrides: {} }, team("support"), m)],
    sampleInputTokens: 0, toolCallsPerRun: 0, toolUnitUsd: 0, monthlyRuns: 1000, keyMode: "hosted", plan: "pro",
  };
  assert.match(estimate({ ...base, basis: "typical" }).summary, /Caution: estimated from typical values/);
  assert.doesNotMatch(estimate({ ...base, basis: "measured" }).summary, /Caution/);
  assert.doesNotMatch(estimate({ ...base, basis: "typical", calibration: [{ inputTokens: 700, outputTokens: 150 }] }).summary, /Caution/);
});

test("a resold model is sized like the original, whatever the reseller charges", () => {
  // kie resells claude-opus-5-5 at $8 output (frontier at $20 direct)
  assert.equal(tierOf({ id: "kie/claude-opus-5-5", output: 8 }), "frontier");
  assert.equal(tierOf({ id: "kie/gpt-5-6-sol", output: 8.4 }), "frontier");
  assert.equal(tierOf({ id: "bedrock/anthropic.claude-haiku-5-5", output: 0.55 }), "light");
  // direct models and unknown resold ones still use their own price
  assert.equal(tierOf({ id: "gemini-3.5-flash-lite", output: 2.5 }), "standard");
  assert.equal(tierOf({ id: "nvidia/nemotron-3-ultra-550b-a55b", output: 2.2 }), "standard");
});

test("industries: banking reuses the measured email triage values", () => {
  const banking = INDUSTRIES.find((i) => i.id === "banking")!;
  const m = findModel("gemini-3.5-flash-lite")!;
  assert.deepEqual(typicalFor(banking, m), typicalFor(team("email"), m));
  assert.ok(banking.measured);
  assert.equal(INDUSTRIES.filter((i) => i.measured).length, 1);
});
