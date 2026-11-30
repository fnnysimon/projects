"use client";

// V2 of the page: pick a team and a model, the token counts are filled in.
// All cost logic lives in lib/ and is tested there.

import { useMemo, useState } from "react";
import { Check, Copy, Plus, RotateCcw, Trash2 } from "lucide-react";
import { estimate, type Workflow } from "@/lib/estimate.ts";
import { importSimExport } from "@/lib/import-sim.ts";
import { CATALOG_AS_OF, MOST_USED, OTHER_MODELS, USAGE_SOURCE, findModel } from "@/lib/catalog.ts";
import { PLANS, PRICES_SOURCE, type PlanId } from "@/lib/prices.ts";
import {
  INDUSTRIES,
  TEAMS,
  TIER_FACTORS,
  tierOf,
  toBlock,
  typicalFor,
  type SimpleBlock,
  type TypicalValues,
} from "@/lib/profiles.ts";

const field =
  "w-full rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";
const label = "mb-1.5 block text-xs font-medium text-muted-foreground";
const card = "rounded-lg border border-border bg-card p-5";

const usd = (n: number) =>
  n >= 1000
    ? `$${Math.round(n).toLocaleString("en-US")}`
    : `$${n.toFixed(n >= 1 ? 2 : n >= 0.01 ? 3 : 5)}`;
const num = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: n < 10 ? 2 : 0 }).format(n);
const pct = (n: number) => `${Math.round(n * 100)}%`;

const PROVIDERS = [...new Set(OTHER_MODELS.map((m) => m.provider))];
const DEFAULT_MODEL = MOST_USED[2].id; // gpt-6-luna

let nextId = 100;
const newBlock = (n: number): SimpleBlock => ({ id: `b${nextId++}`, name: `Agent ${n}`, modelId: DEFAULT_MODEL, overrides: {} });

type Settings = { monthlyRuns: number; keyMode: Workflow["keyMode"]; plan: PlanId };

export function AgentCostPreviewV2() {
  const [groupBy, setGroupBy] = useState<"team" | "industry">("team");
  const [teamId, setTeamId] = useState("support");
  const [blocks, setBlocks] = useState<SimpleBlock[]>([{ id: "b1", name: "Agent", modelId: DEFAULT_MODEL, overrides: {} }]);
  const [settings, setSettings] = useState<Settings>({ monthlyRuns: 1000, keyMode: "hosted", plan: "pro" });
  const [calibration, setCalibration] = useState<Workflow["calibration"]>(null);
  const [cal, setCal] = useState("");
  const [importText, setImportText] = useState("");
  const [importMsg, setImportMsg] = useState<{ ok: boolean; lines: string[] } | null>(null);
  const [copied, setCopied] = useState(false);

  const profiles = groupBy === "team" ? TEAMS : INDUSTRIES;
  const team = profiles.find((t) => t.id === teamId) ?? profiles[0];
  const switchGroup = (g: "team" | "industry") => {
    setGroupBy(g);
    setTeamId(g === "team" ? TEAMS[0].id : INDUSTRIES[0].id);
  };
  const modelOf = (b: SimpleBlock) => findModel(b.modelId) ?? MOST_USED[0];

  const wf: Workflow = useMemo(
    () => ({
      blocks: blocks.map((b) => toBlock(b, team, modelOf(b))),
      sampleInputTokens: 0, // V2: the input is part of the typical prompt
      toolCallsPerRun: 0,
      toolUnitUsd: 0,
      ...settings,
      calibration,
      modelPool: MOST_USED,
      basis: team.measured ? "measured" : "typical",
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [blocks, team, settings, calibration],
  );
  const result = useMemo(() => estimate(wf), [wf]);

  const set = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));
  const setBlock = (id: string, patch: Partial<SimpleBlock>) =>
    setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const override = (b: SimpleBlock, patch: Partial<TypicalValues>) =>
    setBlock(b.id, { overrides: { ...b.overrides, ...patch } });

  const updateCal = (text: string) => {
    setCal(text);
    const runs = text
      .split(/\n/)
      .map((l) => l.match(/(\d[\d,]*)\D+(\d[\d,]*)/))
      .filter((m): m is RegExpMatchArray => !!m)
      .map((m) => ({ inputTokens: Number(m[1].replace(/,/g, "")), outputTokens: Number(m[2].replace(/,/g, "")) }))
      .filter((r) => r.inputTokens > 0 && r.outputTokens > 0);
    setCalibration(runs.length ? runs : null);
  };

  const runImport = () => {
    try {
      const r = importSimExport(importText);
      if (r.blocks.length) {
        setBlocks(
          r.blocks.map((b) => ({
            id: b.id,
            name: b.name,
            modelId: findModel(b.modelId) ? b.modelId : DEFAULT_MODEL,
            overrides: b.promptTokens > 0 ? { promptTokens: b.promptTokens } : {},
          })),
        );
      }
      setImportMsg({
        ok: true,
        lines: [
          `Imported ${r.blocks.length} model block${r.blocks.length === 1 ? "" : "s"}.`,
          ...(r.skipped.length ? [`Skipped (no model cost): ${r.skipped.join(", ")}.`] : []),
          "Answer length and tool turns use the typical values for your team.",
        ],
      });
    } catch (e) {
      setImportMsg({ ok: false, lines: [e instanceof Error ? e.message : "Couldn't read this JSON."] });
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(result.summary);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const byok = settings.keyMode === "byok";
  const runs = settings.monthlyRuns;
  // Where the figure comes from: the more measured, the more it can be trusted.
  const source =
    result.mode === "calibrated"
      ? { label: `Calibrated · ${result.calibrationRuns} run${result.calibrationRuns === 1 ? "" : "s"}`, cls: "bg-ok-bg text-ok", hint: "From this agent's real runs" }
      : team.measured
        ? { label: "Measured · from real runs", cls: "bg-muted text-foreground", hint: "Values measured on 6 real runs in Sim" }
        : { label: "Estimate · typical values", cls: "bg-warn-bg text-warn", hint: "Starting points, not measurements" };

  return (
    <main className="mx-auto min-h-screen w-full max-w-[1280px] px-4 py-6 sm:px-8">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Agent cost preview</h1>
          <p className="mt-1 max-w-xl text-sm text-muted-foreground">
            Three choices, one monthly figure: what your agent will cost before you deploy it.
          </p>
        </div>
        <p className="text-xs text-muted-foreground">
          Prices as of <time dateTime={CATALOG_AS_OF}>{CATALOG_AS_OF}</time> ·{" "}
          <a className="underline underline-offset-2" href={PRICES_SOURCE} target="_blank" rel="noreferrer">source</a>
        </p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-2 lg:gap-8">
        {/* ── Inputs ───────────────────────────── */}
        <section aria-label="Your agent" className="flex min-w-0 flex-col gap-5">
          <div className={card} role="radiogroup" aria-labelledby="team-title">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="team-title" className="text-base font-semibold">1. What does the agent do?</h2>
              <div className="inline-flex rounded-md border border-border p-0.5 text-xs" role="group" aria-label="Group by">
                {(["team", "industry"] as const).map((g) => (
                  <button key={g} type="button" aria-pressed={groupBy === g} onClick={() => switchGroup(g)}
                    className={`rounded px-2.5 py-1 font-medium ${groupBy === g ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"}`}>
                    By {g}
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Pick the closest {groupBy}. It sets typical prompt and answer lengths.</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {profiles.map((t) => {
                const on = t.id === teamId;
                return (
                  <label key={t.id}
                    className={`flex cursor-pointer flex-col rounded-md border px-3 py-2.5 text-left transition-colors ${on ? "border-primary bg-muted" : "border-border hover:bg-muted"}`}>
                    <input type="radio" name="team" value={t.id} checked={on} onChange={() => setTeamId(t.id)} className="sr-only" />
                    <span className="flex items-center justify-between gap-2 text-sm font-medium">
                      {t.label}
                      {t.measured && <span className="rounded-full bg-background px-2 py-0.5 text-[10px] font-medium text-muted-foreground">from real runs</span>}
                    </span>
                    <span className="mt-0.5 text-xs text-muted-foreground">{t.example}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className={card}>
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold">2. Which model?</h2>
                <p className="mt-1 text-xs text-muted-foreground">One line per Agent, Router or Evaluator block. Popular models first.</p>
              </div>
              <button type="button" onClick={() => setBlocks([...blocks, newBlock(blocks.length + 1)])}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-medium hover:bg-muted">
                <Plus size={14} aria-hidden /> Add block
              </button>
            </div>
            <div className="flex flex-col gap-3">
              {blocks.map((b, i) => {
                const m = modelOf(b);
                const typical = typicalFor(team, m);
                const v = { ...typical, ...b.overrides };
                const changed = Object.keys(b.overrides).length > 0;
                const tier = tierOf(m);
                return (
                  <article key={b.id} className="rounded-md border border-border p-4">
                    <div className="flex items-center gap-3">
                      <input aria-label={`Block ${i + 1} name`} className="w-28 shrink-0 bg-transparent text-sm font-semibold outline-none"
                        value={b.name} onChange={(e) => setBlock(b.id, { name: e.target.value })} />
                      <select aria-label={`Model for ${b.name}`} className={field} value={b.modelId}
                        onChange={(e) => setBlock(b.id, { modelId: e.target.value })}>
                        <optgroup label="Popular across AI apps">
                          {MOST_USED.map((x) => <option key={x.id} value={x.id}>{x.label} · {x.provider}</option>)}
                        </optgroup>
                        {PROVIDERS.map((p) => (
                          <optgroup key={p} label={`All models in Sim · ${p}`}>
                            {OTHER_MODELS.filter((x) => x.provider === p).map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
                          </optgroup>
                        ))}
                      </select>
                      <button type="button" aria-label={`Remove ${b.name}`} disabled={blocks.length === 1}
                        onClick={() => setBlocks(blocks.filter((x) => x.id !== b.id))}
                        className="rounded p-1.5 text-muted-foreground hover:bg-muted disabled:opacity-40">
                        <Trash2 size={15} aria-hidden />
                      </button>
                    </div>

                    <div className="mt-3">
                    <p className="text-sm tabular-nums">
                      ~{num(v.promptTokens)} tokens in · ~{num(v.outputTokens)} out
                      {v.toolTurns > 0 && <> · {v.toolTurns} tool turn{v.toolTurns === 1 ? "" : "s"}</>}
                      {v.loopIterations > 1 && <> · ×{v.loopIterations} loop</>}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {changed ? "Your numbers" : `Typical for ${groupBy === "team" ? team.label.toLowerCase() : team.label} on a ${TIER_FACTORS[tier].label}`} · ${m.input} in / ${m.output} out per 1M tokens
                    </p>
                    </div>

                    <details className="mt-3">
                      <summary className="cursor-pointer text-xs text-muted-foreground">Adjust the numbers</summary>
                      <div className="mt-3 grid gap-3 sm:grid-cols-3">
                        <Num id={`${b.id}-p`} label="Tokens in per call" value={v.promptTokens} typical={typical.promptTokens} onChange={(x) => override(b, { promptTokens: x })} />
                        <Num id={`${b.id}-o`} label="Answer tokens" value={v.outputTokens} typical={typical.outputTokens} onChange={(x) => override(b, { outputTokens: x })} />
                        <Num id={`${b.id}-t`} label="Tool-call turns" value={v.toolTurns} typical={typical.toolTurns} onChange={(x) => override(b, { toolTurns: x })} />
                        <Num id={`${b.id}-lt`} label="Long answer tokens" value={v.longAnswer?.tokens ?? 0} typical={typical.longAnswer!.tokens}
                          onChange={(x) => override(b, { longAnswer: { tokens: x, sharePct: v.longAnswer?.sharePct ?? 0 } })} />
                        <Num id={`${b.id}-ls`} label="% with a long answer" max={100} value={v.longAnswer?.sharePct ?? 0} typical={typical.longAnswer!.sharePct}
                          onChange={(x) => override(b, { longAnswer: { tokens: v.longAnswer?.tokens ?? 0, sharePct: x } })} />
                        <Num id={`${b.id}-l`} label="Loop iterations" min={1} value={v.loopIterations} typical={1} onChange={(x) => override(b, { loopIterations: x })} />
                      </div>
                      {changed && (
                        <button type="button" onClick={() => setBlock(b.id, { overrides: {} })}
                          className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground underline underline-offset-2">
                          <RotateCcw size={12} aria-hidden /> Back to typical values
                        </button>
                      )}
                    </details>
                  </article>
                );
              })}
            </div>
          </div>

          <div className={card}>
            <h2 className="mb-4 text-base font-semibold">3. How often?</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              <F label="Runs per month" id="runs">
                <input id="runs" type="number" min={0} className={field} value={runs}
                  onChange={(e) => set({ monthlyRuns: Math.max(0, Number(e.target.value)) })} />
              </F>
              <F label="Keys" id="keys">
                <select id="keys" className={field} value={settings.keyMode}
                  onChange={(e) => set({ keyMode: e.target.value as Workflow["keyMode"] })}>
                  <option value="hosted">Sim-hosted keys</option>
                  <option value="byok">Your own keys (BYOK)</option>
                </select>
              </F>
              <F label="Sim plan" id="plan">
                <select id="plan" className={field} value={settings.plan} onChange={(e) => set({ plan: e.target.value as PlanId })}>
                  {(Object.keys(PLANS) as PlanId[]).map((p) => <option key={p} value={p}>{PLANS[p].label}</option>)}
                </select>
              </F>
            </div>
          </div>

          <details className={card}>
            <summary className="cursor-pointer text-sm font-semibold">
              Calibrate with real runs <span className="font-normal text-muted-foreground">(optional, more accurate)</span>
            </summary>
            <p className="my-3 text-xs leading-relaxed text-muted-foreground">
              Run the workflow 3 to 5 times in Sim on different inputs. For each run, copy its input and output tokens from the logs, one run per line. Their average replaces the typical values.
            </p>
            <F label="Real runs (input tokens, output tokens)" id="cal">
              <textarea id="cal" rows={4} className={`${field} resize-y font-mono text-xs`} value={cal}
                placeholder={"91, 68\n155, 23\n123, 22"} onChange={(e) => updateCal(e.target.value)} />
            </F>
          </details>

          <details className={card}>
            <summary className="cursor-pointer text-sm font-semibold">
              Import a Sim workflow export <span className="font-normal text-muted-foreground">(optional, JSON)</span>
            </summary>
            <p className="my-3 text-xs leading-relaxed text-muted-foreground">
              Paste the JSON returned by <code>GET /api/v2/workflows/&#123;id&#125;/export</code>. Nothing leaves your browser.
            </p>
            <textarea rows={4} className={`${field} resize-y font-mono text-xs`} value={importText}
              onChange={(e) => setImportText(e.target.value)} placeholder='{"data": {"state": {"blocks": { … }}}}' />
            <button type="button" onClick={runImport} disabled={!importText.trim()}
              className="mt-3 rounded-md border border-border px-3 py-2 text-xs font-medium hover:bg-muted disabled:opacity-40">
              Read the export
            </button>
            {importMsg && (
              <ul className={`mt-3 list-disc pl-5 text-xs leading-relaxed ${importMsg.ok ? "text-muted-foreground" : "text-warn"}`}>
                {importMsg.lines.map((l) => <li key={l}>{l}</li>)}
              </ul>
            )}
          </details>
        </section>

        {/* ── Results ──────────────────────────── */}
        <section aria-label="Cost" aria-live="polite" className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-5">
          <div className={card}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold">What drives the cost</h2>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${source.cls}`} title={source.hint}>
                {source.label}
              </span>
            </div>
            <p className="text-lg leading-snug">{result.driver}</p>

            <div className="mt-5 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">Per month, {runs.toLocaleString("en-US")} runs</p>
              <p className="mt-1 text-3xl font-semibold tabular-nums">{usd(result.monthly.expected)}</p>
              <p className="mt-1 text-sm text-muted-foreground tabular-nums">
                Range {usd(result.monthly.low)} to {usd(result.monthly.high)} · {usd(result.expected.totalUsd)} per run
              </p>
              {byok && (
                <p className="mt-3 text-sm tabular-nums">
                  Two bills: <strong>{num(result.expected.simCredits * runs)} Sim credits</strong> ({usd(result.expected.simCredits * runs * 0.005)}) +{" "}
                  <strong>{usd(result.expected.providerUsd * runs)}</strong> to the model provider.
                </p>
              )}
              <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
                {result.mode === "calibrated"
                  ? "Range: the cheapest and the dearest real run."
                  : team.measured
                    ? "Measured on 6 real runs of a similar agent. Calibrate with 3 runs of yours for a figure you can commit to."
                    : "Typical values are starting points, not measurements. Calibrate with 3 real runs for a figure you can commit to."}
              </p>
            </div>
          </div>

          <div className={card}>
            <h2 className="mb-3 text-base font-semibold">What if</h2>
            <ul className="divide-y divide-border">
              {result.whatIf.map((w) => (
                <li key={w.label} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span>{w.label}</span>
                  <span className="tabular-nums">
                    {usd(w.monthlyUsd)}/month{" "}
                    <span className="text-muted-foreground">({w.delta >= 0 ? "+" : "−"}{pct(Math.abs(w.delta))})</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className={card}>
            <h2 className="mb-3 text-base font-semibold">Cost per run, by line</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="pb-2 font-medium">Line</th>
                    <th className="pb-2 text-right font-medium">Sim credits</th>
                    {byok && <th className="pb-2 text-right font-medium">Provider $</th>}
                    <th className="pb-2 text-right font-medium">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {result.expected.lines.map((l, i) => (
                    <tr key={`${l.label}-${i}`} className="border-b border-border last:border-0">
                      <td className="py-2">{l.label}</td>
                      <td className="py-2 text-right tabular-nums">{num(l.credits)}</td>
                      {byok && <td className="py-2 text-right tabular-nums">{l.providerUsd ? usd(l.providerUsd) : "—"}</td>}
                      <td className="py-2 text-right tabular-nums">
                        <span className="inline-flex items-center gap-2">
                          <span className="h-1.5 w-12 overflow-hidden rounded-full bg-muted" aria-hidden>
                            <span className="block h-full bg-primary" style={{ width: pct(l.share) }} />
                          </span>
                          {pct(l.share)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">1 credit = $0.005. Every run pays a 1-credit base fee.</p>
          </div>

          {result.notes.length > 0 && (
            <ul className="list-disc space-y-1 rounded-lg border border-border bg-muted px-8 py-4 text-xs leading-relaxed text-muted-foreground">
              {result.notes.filter((n) => !n.startsWith("Answer length")).map((n) => <li key={n}>{n}</li>)}
            </ul>
          )}

          <div className={card}>
            <h2 className="mb-2 text-base font-semibold">Plan fit</h2>
            <p className="text-sm">{result.planFit.label}</p>
            <p className="mt-1 text-xs text-muted-foreground">{result.planFit.detail}</p>
            {result.planFit.warning && (
              <p className="mt-3 rounded-md bg-warn-bg px-3 py-2 text-sm text-warn">{result.planFit.warning}</p>
            )}
          </div>

          <div className={card}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold">Summary for the budget owner</h2>
              <button type="button" onClick={copy}
                className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-xs font-medium hover:bg-muted">
                {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">{result.summary}</pre>
          </div>

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Unaffiliated prototype. Prices from Sim&apos;s open-source model table; &quot;popular&quot; from OpenRouter&apos;s{" "}
            <a className="underline underline-offset-2" href={USAGE_SOURCE} target="_blank" rel="noreferrer">weekly usage ranking</a>{" "}across AI apps,
            on {CATALOG_AS_OF}. Typical values per team or industry are starting points, not measurements.
          </p>
        </section>
      </div>
    </main>
  );
}

function F({ label: text, id, children }: { label: string; id: string; children: React.ReactNode }) {
  return (
    <div>
      <label className={label} htmlFor={id}>{text}</label>
      {children}
    </div>
  );
}

function Num(props: {
  id: string;
  label: string;
  value: number;
  typical: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
}) {
  const changed = props.value !== props.typical;
  return (
    <F label={props.label} id={props.id}>
      <input id={props.id} type="number" min={props.min ?? 0} max={props.max} className={field}
        value={props.value} onChange={(e) => props.onChange(Math.max(props.min ?? 0, Number(e.target.value) || 0))} />
      <span className="mt-1 block text-[10px] text-muted-foreground">{changed ? `Typical: ${num(props.typical)}` : "Typical"}</span>
    </F>
  );
}
