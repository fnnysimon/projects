# Proposal V2: a cost preview anyone can read at a glance

> **Proposed PR for [Sim](https://github.com/simstudioai/sim)**, second version: the same pre-deploy cost check as the [first proposal](../V1%20proposition-reel/README.md), rebuilt around the builder's experience. You pick what the agent does and which model it uses, and the token counts are filled in for you.
>
> **Try it:** [costly-silk.vercel.app/v2](https://costly-silk.vercel.app/v2) (working prototype, no account needed).

## Summary

The first version gave a reliable figure, but it asked for numbers a builder rarely knows before a first run: prompt tokens, answer tokens, tool-call turns, how many inputs get a long answer. V2 replaces those 10 numbers with 2 choices: **what the agent does** (its team) and **which model** it uses. Each team and model pair comes with typical values the builder can still change. The most used models now come first in the list, followed by every model Sim offers.

| | V1 | V2 |
|---|---|---|
| Controls on screen before the first figure | 15 | **5 (−67%)** |
| Token numbers the builder has to know | 10 | **0** (typical values, still editable) |
| Models in the list | 4 | **99**, the 7 most used first |
| Result on the 6 real runs in Sim | total error 0% | **the same**: the "Email triage" profile uses the measured values |
| Tests on the cost logic | 14 | **20** |

## 1. Problem identified

**Who:** the same builder as in V1, who needs a monthly figure for a budget owner before deploying.

**What V1 asked:** to get a figure, the builder had to fill in 7 numbers per block and 3 more for the input and paid tools.

![V1: 7 numbers per block (1) and a separate card for the input and paid tools (2)](screenshots/v2-blocks-b.png)

- **These numbers aren't known before the agent runs.** "Answer tokens" or "% of inputs with a long answer" only show up in Sim's logs, after the run. Asking for them before the run brings back the problem the preview is meant to solve.
- **Token counts are jargon for a budget owner.** Someone deciding on a budget thinks in "a support agent on a small model", not "720 input tokens, 144 output tokens".
- **4 models out of 99.** V1 listed 4 models. Most builders would look for theirs and fall back on "Other (enter prices)".

## 2. Iteration: from 10 numbers to 2 choices

| Before (V1) | After (V2) | Why |
|---|---|---|
| Type prompt tokens, answer tokens, long answers, tool turns | **Pick a team** (support, sales, marketing, product, design, engineering, finance & ops, email triage) | A team describes the job in the builder's words. It sets typical prompt and answer lengths. |
| The same numbers for every model | **Typical values linked to the model**: light, standard or frontier, read from its price | Frontier models get bigger contexts and often reason before answering, which is billed as output |
| "Input and paid tools" card | **Removed**: the input is part of the typical prompt | One less card. Paid tools are rare in a first estimate. |
| 4 models | **7 most used models first**, then all 99 models in Sim, by provider | Builders find their model without typing prices |
| Every field always visible | **"Adjust the numbers"**, folded. A changed field shows its typical value, and one link resets everything. | The defaults do the work, and the detail is still there when needed |

| Before (V1) | After (V2) |
|---|---|
| ![V1: 7 numbers per block, plus the input and paid tools](screenshots/v2-blocks-b.png) | ![V2: pick a team (1), pick a model and see its typical values (2)](screenshots/v2-blocks-a.png) |

**The typical values follow the model.** Here, an engineer's agent on claude-opus-5-5 (a frontier model): the tokens, the cost driver and the "what if" all update with no field to fill.

![V2: the team (1) and the model (2) set the typical values; the driver sentence follows (3)](screenshots/v2-model-a.png)

**The builder keeps control.** Each field shows its typical value once changed, and one link puts everything back.

![V2: a changed field shows the typical value (4), with a link to reset all of them (5)](screenshots/v2-adjust-a.png)

**Typical values per team and per model**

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

| Model size (from its output price per 1M tokens) | Tokens in | Answer |
|---|---|---|
| Light (up to $1.50) | ×0.8 | ×0.8 |
| Standard (up to $12) | ×1 | ×1 |
| Frontier (above $12) | ×1.3 | ×1.8 |

**Most used models first** (weekly token ranking on [OpenRouter](https://openrouter.ai/rankings), 2026-11-30, models also offered in Sim): deepseek-v4-flash, glm-5.3-flash, gpt-6-luna, claude-opus-5-5, glm-5.3, nemotron-3-ultra, kimi-k3. Then every current model in Sim's table, by provider, with deprecated models left out.

**To be transparent:** only the "Email triage" values are measured, from the 6 real runs in Sim. The other teams and the model factors are starting points, not measurements. The page says so, and invites the builder to calibrate with 3 real runs before committing to a figure. OpenRouter usage mostly reflects coding tools, so it's a proxy for what Sim builders use, not a measure of it.

## 3. Proposed solution

**The same pre-deploy cost check next to the Deploy button, in three choices:**

1. **What does the agent do?** Pick the closest team.
2. **Which model?** One line per Agent, Router or Evaluator block, the most used models first.
3. **How often?** Runs per month, hosted or own keys, Sim plan.

![V2, full page](screenshots/v2-full.png)

The results side stays the same as V1: what drives the cost in one sentence, the monthly figure with its range, "what if", cost per run by line, plan fit and a short summary for the budget owner. When the figure comes from typical values, the summary itself says so and asks for 3 real runs before approval, so the warning travels with the figure. A badge says whether the figure comes from typical values, measured values or calibrated runs.

**Why it fits Sim better than V1**

- **Sim already has the data to replace the typical values.** Sim records the input and output tokens of every run. Averaged per block type and per model across workspaces, they would turn "typical" into "measured", with no change to the page.
- **The model list comes from Sim's own table** (`apps/sim/providers/models.ts`), so new models and prices appear on their own.
- **The workflow already knows the models**, so in Sim only step 1 (the team) and the volume would be left to the builder.

**Out of scope for this PR**

- Typical values measured from Sim's real usage (the next step, which needs Sim's data).
- Grouping by industry rather than by team.
- Paid tools (still in the logic, no longer on the page).
- Retries, fallback models and the weekly credit allowance, as in V1.

## 4. Let's talk

V1 showed the figure could be right. V2 is about making it effortless to get. I'd love to hear how your team thinks about it. **Open to a 15-minute call** whenever suits you.

- **Reply here**, or reach me on GitHub: [@fnnysimon](https://github.com/fnnysimon)

— Fanny

---

*Unaffiliated proposal, based on Sim's public pricing docs and open-source code. Prices and usage ranking read on 2026-11-30. Real runs measured on 2026-11-25.*
