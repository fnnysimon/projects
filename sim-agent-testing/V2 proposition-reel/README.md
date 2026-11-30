# Proposal V2: a cost preview anyone can read at a glance

> [!IMPORTANT]
> **The problem in one sentence:** in Sim, you only see what an agent costs after it has run, so before deploying it a builder can't know what it will cost per month or what drives the bill, and the budget owner has no reliable figure to approve.

> **Proposed PR for [Sim](https://github.com/simstudioai/sim):** a pre-deploy cost check built around the builder's experience. You pick what the agent does and which model it uses, and the token counts are filled in for you.
>
> **Try it:** [costly-silk.vercel.app/v2](https://costly-silk.vercel.app/v2) (working prototype, no account needed).

## Summary

**Sim already records the tokens of every run. This proposal uses them to show what an agent will cost before it runs.**

- **The idea:** a cost check next to the Deploy button that answers "what will this agent cost per month, and why?", before any credit is spent.
- **Two choices, no token numbers:** the builder picks **what the agent does** (its team or industry) and **which model** it uses. Typical values fill in, and the builder can still change them.
- **Where each figure comes from, most reliable first:** this agent's own runs → Sim's averages for the same model and block type → a typical value for the team or industry when there's no data yet. The page always says which one it's using.

| | This proposal |
|---|---|
| Controls on screen before the first figure | **5** |
| Token numbers the builder has to know | **0** (typical values, still editable) |
| Source of the figure shown on the page | **yes**: estimate, measured or calibrated |
| Models in the list | **99**, 7 popular ones first |
| Checked against real runs | the "Email triage" profile uses values measured on **6 real runs in Sim** |
| Tests on the cost logic | **23** |

## 1. Problem identified

**Who:** a builder who needs a monthly figure for a budget owner before deploying an agent.

- **Cost only shows after the run.** Sim shows one total per run in the logs. There is no figure before the first run, and no split by block.
- **The numbers a cost estimate needs aren't known before the agent runs.** Prompt length, answer length or the share of long answers only show up in Sim's logs, after the run. Asking the builder for them brings back the problem the preview is meant to solve.
- **Token counts are jargon for a budget owner.** Someone deciding on a budget thinks in "a support agent on a small model", not "720 input tokens, 144 output tokens".
- **Sim offers 99 models.** Prices differ by more than 100× between them, so the model choice has to be easy to find and easy to compare.

**Already requested on similar products.** No Sim user has asked for a pre-run estimate on GitHub yet. These feature requests come from products close to Sim (AI agents, credits, shared team budgets). The goal is to **anticipate a problem Sim's users are likely to hit**, since users of these products have already run into it.

| Product | What users ask for | Signal |
|---|---|---|
| [Cursor](https://forum.cursor.com/t/pre-execution-cost-estimate-confirmation-for-expensive-operations/160376) (May 2026) | The estimated cost **before** an action, with a confirmation above a threshold the user sets | Cursor's team replied that users have asked for this before, and that it's on their radar |
| [Figma](https://forum.figma.com/suggest-a-feature-11/ai-credits-consumption-ai-credit-estimator-59728) (Nov 2026) | An AI credit estimator before an agent request, then approve or cancel. One question cost 2,298 credits. | A second user's company shares credits across the team: the budget owner's case |
| [OpenAI developer forum](https://community.openai.com/t/how-do-you-forecast-what-an-ai-feature-will-actually-cost-before-you-build-it/1382064) (May 2026) | How to forecast what an AI feature will cost before building it; the real bill was nothing like the estimate | 25 likes, 666 views |
| [n8n](https://community.n8n.io/t/n8n-ai-cost-estimator-workflow/277203) | A user built their own AI cost estimator, because n8n has none | Users also ask n8n for the tokens used by agents, after the run |

The same objection comes up on Cursor and Figma: an exact figure before the run is hard, because it depends on what the agent does. This proposal answers it with a range, a source badge and calibration on 3 real runs.

## 2. Design choices: from token numbers to 2 choices

| Choice | Why |
|---|---|
| **Pick a team or an industry** (8 teams, 7 industries) | It describes the job in the builder's words, and sets typical prompt and answer lengths |
| **Typical values linked to the model**: light, standard or frontier, read from its family (a resold model is sized like the original), or else from its price | Frontier models get bigger contexts and often reason before answering, which is billed as output |
| **No separate input or paid-tools card**: the input is part of the typical prompt | One less card. Paid tools are rare in a first estimate. |
| **7 popular models first**, then all 99 models in Sim, by provider | Builders find their model without typing prices |
| **A badge for each source**: Estimate (amber), Measured (grey), Calibrated (green) | The budget owner sees at once how far to trust the figure |
| **"Adjust the numbers"**, folded. A changed field shows its typical value, and one link resets everything. | The defaults do the work, and the detail is still there when needed |

**Two choices instead of token numbers.** The builder picks a team (1) and a model (2); the typical values appear under the model.

![Pick a team (1), pick a model and see its typical values (2)](screenshots/v2-blocks-a.png)

**The typical values follow the model.** Here, an engineer's agent on claude-opus-5-5 (a frontier model): the tokens, the cost driver and the "what if" all update with no field to fill.

![The team (1) and the model (2) set the typical values; the driver sentence follows (3)](screenshots/v2-model-a.png)

**The builder keeps control.** Each field shows its typical value once changed, and one link puts everything back.

![A changed field shows the typical value (4), with a link to reset all of them (5)](screenshots/v2-adjust-a.png)

**By team or by industry.** One switch changes how the profiles are grouped. A profile measured on real runs says so, and the badge next to the figure follows.

![The team / industry switch (6), a profile measured on real runs (7), and the badge that follows (8)](screenshots/v2-industry-a.png)

**To be transparent:** only the "Email triage" values (and "Banking & insurance", which reuses them) are measured, from the 6 real runs in Sim. The other profiles and the model factors are starting points, not measurements. The page says so in the badge and in the summary, and invites the builder to calibrate with 3 real runs before committing to a figure.

<details>
<summary><strong>Typical values per team, industry and model</strong> (click to open)</summary>

| Team | What the agent does | Tokens in | Answer | Long answer | Tool turns |
|---|---|---|---|---|---|
| Customer support | Sorts a ticket and drafts a reply | 900 | 180 | 400 (25%) | 1 |
| Sales | Researches a lead, writes a first email | 1,200 | 250 | 500 (20%) | 2 |
| Marketing | Drafts a post or a newsletter section | 800 | 600 | 1,200 (20%) | 0 |
| Product manager | Summarises user feedback into themes | 3,000 | 500 | 1,000 (20%) | 0 |
| Designer | Reviews UX copy and suggests fixes | 1,500 | 400 | 800 (20%) | 0 |
| Engineer | Reviews a pull request and summarises it | 4,000 | 500 | 1,200 (25%) | 2 |
| Finance & ops | Reads an invoice, extracts the fields | 2,000 | 150 | 300 (10%) | 0 |
| **Email triage** | Sorts client emails, summarises urgent ones | **550** | **25** | **80 (20%)** | **0** |

| Industry | What the agent does | Tokens in | Answer | Long answer | Tool turns |
|---|---|---|---|---|---|
| Tech & SaaS | Answers product questions from the docs | 2,500 | 300 | 700 (20%) | 1 |
| **Banking & insurance** | Sorts client emails, summarises urgent ones | **550** | **25** | **80 (20%)** | **0** |
| Retail & e-commerce | Answers order and return questions | 1,000 | 150 | 350 (20%) | 2 |
| Healthcare | Summarises a patient message for the care team | 1,200 | 200 | 500 (20%) | 0 |
| Legal | Reviews a contract clause and flags risks | 5,000 | 600 | 1,500 (25%) | 0 |
| Media & marketing | Drafts social posts from an article | 2,000 | 500 | 1,000 (20%) | 0 |
| Logistics | Extracts shipment details from emails | 800 | 120 | 250 (10%) | 1 |

| Model size (from its family, or its output price per 1M tokens) | Tokens in | Answer |
|---|---|---|
| Light (up to $1.50) | ×0.8 | ×0.8 |
| Standard (up to $12) | ×1 | ×1 |
| Frontier (above $12) | ×1.3 | ×1.8 |

A model resold by another provider (Azure, Bedrock, Vertex, kie…) is sized like the original: kie's claude-opus-5-5 costs $8 per 1M output tokens, but stays a frontier model.

**Popular across AI apps, first** (weekly token ranking on [OpenRouter](https://openrouter.ai/rankings), 2026-11-30, models also offered in Sim): deepseek-v4-flash, glm-5.3-flash, gpt-6-luna, claude-opus-5-5, glm-5.3, nemotron-3-ultra, kimi-k3. Then every current model in Sim's table, by provider, with deprecated models left out. OpenRouter mostly reflects coding tools, so in Sim this order would come from Sim's own usage.

</details>

## 3. Proposed solution

**A pre-deploy cost check next to the Deploy button, in three choices:**

1. **What does the agent do?** Pick the closest team or industry.
2. **Which model?** One line per Agent, Router or Evaluator block, popular models first.
3. **How often?** Runs per month, hosted or own keys, Sim plan.

![Full page](screenshots/v2-full.png)

The results side shows what drives the cost in one sentence, the monthly figure with its range, "what if", cost per run by line, plan fit and a short summary for the budget owner. When the figure comes from typical values, the summary itself says so and asks for 3 real runs before approval, so the warning travels with the figure. A badge next to the figure says where it comes from:

| Badge | Source | When |
|---|---|---|
| **Estimate · typical values** (amber) | The typical values of the team or industry, adjusted for the model | No real data yet |
| **Measured · from real runs** (grey) | Values measured on real runs of the same kind of agent | Today: "Email triage" and "Banking & insurance". In Sim: averages for the same model and block type |
| **Calibrated · n runs** (green) | This agent's own runs, pasted from Sim's logs | After 3 to 5 test runs |

**Why it fits Sim**

- **Sim already has the data to replace the typical values.** Sim records the input and output tokens of every run. Averaged per model and block type, they would turn most "Estimate" badges into "Measured".
- **The model list comes from Sim's own table** (`apps/sim/providers/models.ts`), so new models and prices appear on their own.
- **The workflow already knows the models**, so in Sim only step 1 (the team or industry) and the volume would be left to the builder.

## 4. What Sim would need to build

The prototype runs entirely in the browser. Bringing it into Sim is mostly reusing what exists, plus one new piece of data work.

| Piece | Already in Sim? | Work |
|---|---|---|
| Pricing rules and model prices | **Yes**: `apps/sim/providers/models.ts`, `apps/sim/lib/billing/constants.ts` | None: read them instead of the prototype's snapshot |
| Blocks, models, prompts and loops of the workflow | **Yes**: in the workflow state | Read them, instead of asking the builder |
| Tokens per run | **Yes**: recorded in the logs | Use them for the "Calibrated" source: the builder picks runs instead of pasting numbers |
| Cost logic | No | Port the pure functions from `lib/` (23 tests come with them) |
| The panel next to Deploy | No | One panel: the driver sentence, monthly figure, range, badge, "what if", summary |
| Averages per model and block type | No | **New:** a periodic job that averages input and output tokens per model and block type, across workspaces |

**Limits for the averages job**

- **Averages only:** token counts per model and block type, never prompts, inputs or answers.
- **A minimum sample:** an average is shown only when it comes from enough workspaces, so no single workspace can be identified.
- **Opt-out** per workspace, and a privacy review before it ships.

Without the averages job, the panel still works: it uses typical values and calibration, as the prototype does today.

**Out of scope for this PR**

- The averages job itself (it needs Sim's data and a privacy review).
- Paid tools (still in the logic, no longer on the page).
- Retries, fallback models and the weekly credit allowance.

**Would it solve the problem once shipped?** Mostly: the *before* and the *why*, fully; a *reliable* figure, only with real runs. The open points (the monthly volume, the range, estimated vs actual after Deploy) and how to measure success are in the [audit after launch](../method/I-audit-after-launch/README.md).

## 5. Let's talk

The goal is a cost figure any builder can get in a few seconds, and any budget owner can trust. I'd love to hear how your team thinks about it. **Open to a 15-minute call** whenever suits you.

- **Reply here**, or reach me on GitHub: [@fnnysimon](https://github.com/fnnysimon)

— Fanny

---

*Unaffiliated proposal, based on Sim's public pricing docs and open-source code. Prices and usage ranking read on 2026-11-30. Real runs measured on 2026-11-25.*
