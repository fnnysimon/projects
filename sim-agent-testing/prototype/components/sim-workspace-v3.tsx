"use client";

// V3: the cost preview inside a Sim-like workspace, plus what agents really used.
// - Settings sidebar: a "Cost preview" entry under Subscription.
// - Canvas: the period's projected cost, and each agent's last 30 days.
// All numbers come from lib/usage.ts on the demo data in lib/demo-usage.ts.

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Calculator,
  CreditCard,
  GitBranch,
  KeyRound,
  Play,
  Settings,
  User,
  Users,
  Workflow as WorkflowIcon,
  Wrench,
} from "lucide-react";
import { AgentCostPreviewV2 } from "@/components/agent-cost-preview-v2";
import { DEMO_PERIOD, DEMO_PLAN, DEMO_TODAY, DEMO_WORKFLOWS, demoUsage, type DemoBlock } from "@/lib/demo-usage.ts";
import { PLANS } from "@/lib/prices.ts";
import { projectPeriod, usageByBlock, usageByWorkflow, type Projection } from "@/lib/usage.ts";

const card = "rounded-lg border border-border bg-card";
const credits = (n: number) => Math.round(n).toLocaleString("en-US");
const usd = (n: number) => `$${n.toFixed(2)}`;
const tokens = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1000 ? `${Math.round(n / 1000)}K` : `${Math.round(n)}`;
const dayOf = (offset: number) => {
  const d = new Date(`${DEMO_PERIOD.start}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
};

type Route = { view: "workflow"; id: string } | { view: "settings"; tab: "subscription" | "cost-preview" };

function parse(hash: string): Route {
  const h = hash.replace(/^#/, "");
  if (h === "settings/cost-preview") return { view: "settings", tab: "cost-preview" };
  if (h.startsWith("settings")) return { view: "settings", tab: "subscription" };
  return { view: "workflow", id: DEMO_WORKFLOWS.some((w) => w.id === h) ? h : DEMO_WORKFLOWS[0].id };
}

export function SimWorkspaceV3() {
  const [route, setRoute] = useState<Route>({ view: "workflow", id: DEMO_WORKFLOWS[0].id });
  useEffect(() => {
    const sync = () => setRoute(parse(window.location.hash));
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const rows = useMemo(() => demoUsage(), []);
  const plan = PLANS[DEMO_PLAN];
  const projection = useMemo(() => projectPeriod(rows, DEMO_PERIOD, DEMO_TODAY, plan.credits), [rows, plan.credits]);

  return (
    <div className="flex min-h-screen bg-muted/40 text-foreground">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r border-border bg-background">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3.5">
          <span className="grid size-6 place-items-center rounded bg-primary text-[11px] font-bold text-white">S</span>
          <span className="text-sm font-semibold">Advisory team</span>
        </div>

        {route.view === "workflow" ? (
          <nav aria-label="Workflows" className="flex-1 px-2 py-3">
            <p className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Workflows</p>
            {DEMO_WORKFLOWS.map((w) => (
              <a key={w.id} href={`#${w.id}`} aria-current={route.id === w.id ? "page" : undefined}
                className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm ${route.id === w.id ? "bg-muted font-medium" : "text-muted-foreground hover:bg-muted"}`}>
                <WorkflowIcon size={15} aria-hidden /> {w.name}
              </a>
            ))}
          </nav>
        ) : (
          <nav aria-label="Settings" className="flex-1 px-2 py-3">
            <a href={`#${DEMO_WORKFLOWS[0].id}`} className="mb-2 flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted">
              <ArrowLeft size={15} aria-hidden /> Back to workspace
            </a>
            <p className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Settings</p>
            <SettingsItem icon={User} label="General" />
            <SettingsItem icon={CreditCard} label="Subscription" href="#settings/subscription" on={route.tab === "subscription"} />
            <SettingsItem icon={Calculator} label="Cost preview" href="#settings/cost-preview" on={route.tab === "cost-preview"} badge="New" />
            <SettingsItem icon={Users} label="Team" />
            <SettingsItem icon={KeyRound} label="API keys" />
            <SettingsItem icon={KeyRound} label="Your own keys (BYOK)" />
          </nav>
        )}

        <div className="border-t border-border px-2 py-3">
          <a href="#settings/subscription" aria-current={route.view === "settings" ? "page" : undefined}
            className={`flex items-center gap-2 rounded-md px-2 py-1.5 text-sm ${route.view === "settings" ? "bg-muted font-medium" : "text-muted-foreground hover:bg-muted"}`}>
            <Settings size={15} aria-hidden /> Settings
          </a>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        {route.view === "workflow" ? (
          <WorkflowView id={route.id} rows={rows} projection={projection} />
        ) : route.tab === "subscription" ? (
          <SubscriptionView projection={projection} />
        ) : (
          <div className="bg-background">
            <AgentCostPreviewV2 />
          </div>
        )}
      </main>
    </div>
  );
}

function SettingsItem(props: { icon: typeof User; label: string; href?: string; on?: boolean; badge?: string }) {
  const Icon = props.icon;
  const cls = `flex items-center gap-2 rounded-md px-2 py-1.5 text-sm ${props.on ? "bg-muted font-medium" : "text-muted-foreground"} ${props.href ? "hover:bg-muted" : "cursor-default opacity-60"}`;
  const inner = (
    <>
      <Icon size={15} aria-hidden /> <span className="flex-1">{props.label}</span>
      {props.badge && <span className="rounded-full bg-ok-bg px-1.5 py-0.5 text-[10px] font-medium text-ok">{props.badge}</span>}
    </>
  );
  return props.href ? (
    <a href={props.href} aria-current={props.on ? "page" : undefined} className={cls}>{inner}</a>
  ) : (
    <span className={cls}>{inner}</span>
  );
}

/** The period's projected cost: credits and dollars first, tokens second. */
function PeriodCard({ projection: p, compact = false }: { projection: Projection; compact?: boolean }) {
  const plan = PLANS[DEMO_PLAN];
  const over = p.planShare > 1;
  const usedPct = Math.min(100, (p.spent.credits / plan.credits) * 100);
  const projPct = Math.min(100, p.planShare * 100);
  return (
    <section aria-label="Estimated cost this period" className={`${card} p-4 ${compact ? "w-[320px]" : ""}`}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xs font-medium text-muted-foreground">Estimated cost this month · workspace</h2>
        <span className="text-[10px] text-muted-foreground">Updated daily</span>
      </div>
      <div data-figure className="mt-1.5">
        <p className="text-2xl font-semibold tabular-nums">
          ~{credits(p.projected.credits)} credits <span className="text-base font-normal text-muted-foreground">({usd(p.projected.costUsd)})</span>
        </p>
        <p className={`mt-0.5 text-sm tabular-nums ${over ? "text-warn" : "text-muted-foreground"}`}>
          {Math.round(p.planShare * 100)}% of your {plan.label.split(" ")[0]} plan by {dayOf(p.daysTotal)}, at this rate
        </p>
      </div>

      <div className="relative mt-3 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
        <span className={`absolute inset-y-0 left-0 ${over ? "bg-warn/25" : "bg-primary/20"}`} style={{ width: `${projPct}%` }} />
        <span className={`absolute inset-y-0 left-0 ${over ? "bg-warn" : "bg-primary"}`} style={{ width: `${usedPct}%` }} />
      </div>
      <p className="mt-1.5 flex justify-between text-[11px] text-muted-foreground tabular-nums">
        <span>{credits(p.spent.credits)} used · day {p.daysElapsed} of {p.daysTotal}</span>
        <span>{credits(plan.credits)} in plan</span>
      </p>

      {over && p.planEndsOnDay !== null && (
        <p className="mt-3 rounded-md bg-warn-bg px-2.5 py-1.5 text-xs text-warn">
          Your plan&apos;s credits run out around {dayOf(p.planEndsOnDay)}.
        </p>
      )}
      <p className="mt-2 text-[11px] text-muted-foreground tabular-nums">
        ~{tokens(p.projected.tokens)} tokens · ~{credits(p.projected.runs)} runs by month end
        {p.early && " · early estimate, the rate settles after 3 days"}
      </p>
    </section>
  );
}

function WorkflowView({ id, rows, projection }: { id: string; rows: ReturnType<typeof demoUsage>; projection: Projection }) {
  const wf = DEMO_WORKFLOWS.find((w) => w.id === id)!;
  const byBlock = usageByBlock(rows, wf.id, DEMO_TODAY);
  const total = usageByWorkflow(rows, wf.id, DEMO_TODAY);
  const baseFee = total.runs; // 1 credit per run
  const topAgent = [...byBlock.entries()].sort((a, b) => b[1].credits - a[1].credits)[0]?.[0];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between gap-3 border-b border-border bg-background px-5 py-3">
        <h1 className="text-sm font-semibold">{wf.name}</h1>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground tabular-nums">
            Last 30 days: {credits(total.credits)} credits ({usd(total.costUsd)}) · {credits(total.runs)} runs
          </span>
          <button type="button" className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white">
            <Play size={13} aria-hidden /> Deploy
          </button>
        </div>
      </header>

      <div className="relative flex-1 overflow-auto bg-[radial-gradient(circle,_var(--border)_1px,_transparent_1px)] [background-size:18px_18px] p-5">
        <PeriodCard projection={projection} compact />

        <div className="mt-14 flex items-start gap-3 pb-10">
          {wf.blocks.map((b, i) => (
            <div key={b.id} className="flex items-start gap-3">
              <BlockCard block={b} usage={byBlock.get(b.id)} top={b.id === topAgent} />
              {i < wf.blocks.length - 1 && <ArrowRight size={16} className="mt-[74px] shrink-0 text-muted-foreground" aria-hidden />}
            </div>
          ))}
        </div>

        <p className="max-w-xl text-[11px] leading-relaxed text-muted-foreground">
          Base fees: {credits(baseFee)} credits over 30 days ({Math.round((baseFee / total.credits) * 100)}% of this workflow&apos;s cost). Every run pays 1 credit, whatever the agents use.
          Demo workspace, made-up usage.
        </p>
      </div>
    </div>
  );
}

const ICONS = { start: Play, agent: Bot, condition: GitBranch, tool: Wrench } as const;

function BlockCard({ block, usage, top }: { block: DemoBlock; usage?: ReturnType<typeof usageByBlock> extends Map<string, infer U> ? U : never; top: boolean }) {
  const Icon = ICONS[block.kind];
  return (
    <div className="flex w-44 flex-col gap-1.5">
      {/* 30-day usage sits above the agent block, like a label on the canvas. */}
      <div className="h-12">
        {block.kind === "agent" && usage && (
          <p className={`w-max whitespace-nowrap rounded-md border px-2 py-1 text-[11px] leading-snug tabular-nums ${top ? "border-warn/40 bg-warn-bg text-warn" : "border-border bg-background text-muted-foreground"}`}>
            <span className="font-semibold text-foreground">~{tokens(usage.tokens)} tokens</span> · 30 days
            <br />
            {credits(usage.credits)} credits ({usd(usage.costUsd)}){top && " · top agent"}
          </p>
        )}
      </div>
      <div className={`${card} p-3 shadow-sm`}>
        <p className="flex items-center gap-2 text-sm font-medium">
          <span className="grid size-6 place-items-center rounded bg-muted"><Icon size={14} aria-hidden /></span>
          {block.name}
        </p>
        <p className="mt-1.5 text-[11px] text-muted-foreground">
          {block.kind === "agent" ? block.modelId : block.kind === "start" ? "Trigger" : block.kind === "condition" ? "Condition" : "Tool"}
        </p>
      </div>
    </div>
  );
}

function SubscriptionView({ projection }: { projection: Projection }) {
  const plan = PLANS[DEMO_PLAN];
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5 px-6 py-8">
      <div>
        <h1 className="text-xl font-semibold">Subscription</h1>
        <p className="mt-1 text-sm text-muted-foreground">{plan.label} · {credits(plan.credits)} credits a month · period {dayOf(0)} to {dayOf(projection.daysTotal)}</p>
      </div>
      <PeriodCard projection={projection} />
      <a href="#settings/cost-preview" className={`${card} flex items-center justify-between gap-4 p-4 hover:bg-muted`}>
        <span>
          <span className="flex items-center gap-2 text-sm font-medium"><Calculator size={15} aria-hidden /> Planning a new agent?</span>
          <span className="mt-1 block text-xs text-muted-foreground">Estimate its monthly cost before you deploy it, and see what drives it.</span>
        </span>
        <span className="shrink-0 text-xs font-medium underline underline-offset-2">Open cost preview</span>
      </a>
    </div>
  );
}
