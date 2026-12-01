# Proposal V3: know what agents cost, before and after you deploy them

> [!IMPORTANT]
> **The problem in one sentence:** in Sim, you only see what an agent costs after it has run, so before deploying it a builder can't know what it will cost per month or what drives the bill, and the budget owner has no reliable figure to approve.

> **Proposed PR for [Sim](https://github.com/simstudioai/sim):** the smallest change that answers the whole problem. A cost preview reached from the Settings sidebar, then two figures Sim can already compute from its own usage log: where this month's bill is heading, and what each agent used over the last 30 days.
>
> **Try it:** [costly-silk.vercel.app/v3](https://costly-silk.vercel.app/v3) (working prototype, no account needed, demo workspace).

## Summary

**Everyone who asked for this was already paying. So the answer lives where paying users look: their workspace and their subscription.**

- **Before deploying:** a **Cost preview** entry in the Settings sidebar, under Subscription, estimates a new agent's monthly cost and says what drives it.
- **While it runs:** the canvas shows **where this month's bill is heading**, updated daily, in credits and dollars first, then as a share of the plan.
- **Per agent:** each Agent block shows **what it used over the last 30 days**, in tokens and credits.

| | This proposal |
|---|---|
| New screens | **0**: one sidebar entry, one panel, one label per Agent block |
| New data to collect | **0** for the projection; **1 field** (the block id) for per-agent usage |
| Requests for a cost figure that came from paying users | **7 out of 7** |
| Pure logic for the projection and the 30-day usage | **about 120 lines**, 8 tests |
| Parts of the problem covered | **3 out of 3**: the figure before, the driver, a figure you can trust |

## 1. Did users ask before or after paying?

**After, every time.** Nobody asked while choosing a plan. They all asked once they were running agents and spending credits.

| Request | Who | Already paying or running agents? | When |
|---|---|---|---|
| [simstudioai/sim#117](https://github.com/simstudioai/sim/issues/117) Cost tracker | Sim's team | Wants to know what an execution costs, and a dashboard of past runs | **After** |
| [simstudioai/sim#176](https://github.com/simstudioai/sim/issues/176) | Sim's team | Show users how often and how much their executions cost | **After** |
| [simstudioai/sim#3700](https://github.com/simstudioai/sim/issues/3700) | A cost-tool company | Already runs multi-agent workflows, asks which block costs most | **After** |
| [simstudioai/sim#9620](https://github.com/simstudioai/sim/issues/9620) | A user | Holds 4,000 credits (Free gives 1,000) and is blocked | **After** |
| [Cursor forum](https://forum.cursor.com/t/pre-execution-cost-estimate-confirmation-for-expensive-operations/160376) | A user | Already runs subagents, wants to avoid unexpected charges | **After** |
| [Figma forum](https://forum.figma.com/suggest-a-feature-11/ai-credits-consumption-ai-credit-estimator-59728) | 3 users | Already use the agents; one question cost 2,298 credits | **After** |
| [OpenAI forum](https://community.openai.com/t/how-do-you-forecast-what-an-ai-feature-will-actually-cost-before-you-build-it/1382064) | A developer | Paying API customer, surprised by the bill | **After** |

**One nuance:** on the Free plan, Sim-hosted models don't run ("available on paid plans"). Someone who hasn't paid can't even measure what an agent would cost, so a need *before* paying may exist. Nobody has expressed it, though. It's an inference, so this proposal doesn't add anything to the public pricing page.

## 2. The entry point: Settings, under Subscription

Paying users look at Subscription when they wonder what they'll spend. That's where the preview goes, with one link from the subscription page itself.

![The Settings sidebar with a Cost preview entry under Subscription, and a link from the subscription page](screenshots/v3-sidebar-a.png)

1. **Cost preview** in the Settings sidebar, under Subscription.
2. On the subscription page, a link for builders planning a new agent.

The preview estimates a new agent's monthly cost from what it does, its model and how often it runs, and says what drives the cost:

![The cost preview opened from Settings](screenshots/v3-cost-preview.png)

## 3. Where this month's bill is heading

On the canvas, one panel answers "at this rate, what will I have spent by the end of the month?". It changes once a day.

![The canvas panel: estimated cost this month, share of the plan, and the day the credits run out](screenshots/v3-projection-a.png)

3. **Credits and dollars first**, then the share of the plan. Plans are counted in credits (6,000 a month on Pro), so the figure reads directly against the limit.
4. **When the plan runs out** at this rate, so the budget owner can act before it happens.

**How it's computed:** spend so far in the billing period ÷ full days elapsed × days in the period. Only full days count, so the figure is stable for the day. Before the third day, the panel says the estimate is early.

**Why not tokens first:** in the demo workspace, the "Email triage" workflow used 2.4M tokens in 30 days, yet 95% of its cost is Sim's base fee (1 credit per run). A token count alone would hide what drives the bill. Tokens stay on the panel, on the line below.

## 4. What each agent used over the last 30 days

Above each Agent block, a label shows its tokens and credits over the last 30 days. The agent that costs the most stands out.

![Each Agent block shows its tokens and credits over 30 days](screenshots/v3-agents-a.png)

5. **Tokens and credits per agent**, over 30 days, with your own keys included (their tokens are logged at $0 on Sim's bill).
6. **The whole workflow** over 30 days, base fees included.

## 5. Why it's little code

Sim already writes every model call and every base fee to its usage log, with the cost, the tokens, the workflow and the billing period. It already sums that log per period, with an index for it.

| Piece | Data Sim already has | New code |
|---|---|---|
| Cost preview in Settings | The estimate logic, pricing each call with Sim's own `priceTokenUsage` | One sidebar entry and one link |
| Month-end projection | Spend so far in the billing period (indexed sum) | One pure function, then one panel |
| Workflow over 30 days | Cost and tokens per workflow, own keys included | One query by workflow |
| Agent over 30 days | Cost and tokens per call | **One field:** the block id, written with the usage metadata. The log doesn't seem to store it today. |

In the prototype, the projection and the 30-day usage are about 120 lines of pure logic ([`lib/usage.ts`](../prototype/lib/usage.ts)), with 8 tests ([`lib/usage.test.ts`](../prototype/lib/usage.test.ts)). The demo data follows the shape of Sim's usage log ([`lib/demo-usage.ts`](../prototype/lib/demo-usage.ts)).

**Two small PRs, easier to review than one:**
1. The estimate logic and its tests, with no UI.
2. The projection, the 30-day usage and the 3 UI pieces, once the first one is accepted.

## 6. Does it solve the whole problem?

| Part of the problem | How V3 answers it |
|---|---|
| Know the monthly cost **before** deploying | The cost preview: typical values, or calibrated on a few runs. Sim's dry runs ([simstudioai/sim#10402](https://github.com/simstudioai/sim/pull/10402)) can provide those runs without side effects. |
| Know **what drives** the bill | The preview's driver sentence, then the real tokens and credits of each agent over 30 days |
| A **reliable** figure for the budget owner | The month-end projection, from real usage: real volume, real answers |
| The number of runs, the biggest unknown | Typed in the preview at first, then **measured** once the agent has run a few days |

**The one limit left:** for a brand-new agent that hasn't run yet, the number of runs is still a guess. The figure becomes reliable after a few days of real use, when the projection takes over.

**Out of scope:** the public pricing page, alerts by email, spend limits (see [simstudioai/sim#9329](https://github.com/simstudioai/sim/pull/9329), which this complements: the projection gives the figure, a limit enforces it), and the weekly credit allowance.

## 7. Let's talk

The goal is a cost figure any builder can get before deploying, and any budget owner can trust after. I'd love to hear how your team thinks about it. **Open to a 15-minute call** whenever suits you.

- **Reply here**, or reach me on GitHub: [@fnnysimon](https://github.com/fnnysimon)

— Fanny

---

*Unaffiliated proposal, based on Sim's public pricing docs and open-source code (usage log schema read on 2026-11-30). The demo workspace and its usage are made up.*
