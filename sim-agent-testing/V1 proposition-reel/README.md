# Proposal V1 : a cost preview before deploying an agent

> **Proposed PR for [Sim](https://github.com/simstudioai/sim)**: a pre-deploy cost check that answers "what will this agent cost per month, and why?" before the agent goes live.
>
> **Try it:** [costly-silk.vercel.app](https://costly-silk.vercel.app) (working prototype, no account needed)
>
> **Second version:** [V2 proposition-reel](../V2%20proposition-reel/README.md), simpler inputs built around the builder's experience.

## Summary

In Sim, the cost of a run only shows after the run, as one total in the logs. Before deploying, a builder can't tell what an agent will cost per month or which block drives the bill. I built a standalone cost preview, checked it against 6 real runs in Sim, and reworked it based on what those runs showed. This PR proposes bringing that check into Sim, next to the Deploy button.

| | |
|---|---|
| Steps to get a monthly figure | **7 → 3 (−57%)**, with no test run, no credits and no API key |
| Error on the total cost per run, vs 6 real runs | **0%** (target: within ±20%) |
| Real runs inside the estimated range | **6 of 6** (the first version: 1 of 6) |
| Error on Sim's own bill | **0%** (1 credit per run, 6 of 6 runs) |

## 1. Problem identified

**Who:** the builder who needs budget approval to deploy an agent, and the budget owner who approves it.

**Today:** to answer "what will this cost per month?", the builder has to:

1. run the agent on sample inputs (this spends credits, and fails on the free plan without an API key);
2. open each run's log, one at a time;
3. read each run's total, with no breakdown by block;
4. look up the model's token prices on the provider's site, when using their own key;
5. build a spreadsheet: average cost × monthly volume;
6. guess which block drives the cost;
7. write the business case by hand.

![Sim's run logs: the cost only appears after each run, and failed runs are charged too](screenshots/sim-logs.png)

**Evidence from GitHub:** cost questions keep coming up, all after the run: a user blocked despite 4,000 credits ([#9620](https://github.com/simstudioai/sim/issues/9620)), "how much it costs me to run the execution" ([#117](https://github.com/simstudioai/sim/issues/117), which led to the current after-run cost tracker), and "which block in a workflow is the most expensive?" ([#3700](https://github.com/simstudioai/sim/issues/3700)). No issue asks for a pre-run estimate yet: this proposal is a bet that one would help.

**Gaps found while testing:**

| Gap | What happened |
|---|---|
| Failed runs are charged | 9 failed runs cost 1 credit each, including runs that failed in 30 ms because no key was set |
| With your own key, the model cost shows as $0 | The token cost goes to the provider and appears nowhere in Sim's logs |
| A retired model is still offered | gemini-2.5-flash-lite is in the model list, but Google refuses it to new users: the run fails with a 404 |

## 2. Iterations

### Iteration 1: put the levers first

The first version opened with a table of credits and dollars (low / expected / high). A budget owner decides on levers, not on a table, so the results now open with one sentence naming what drives the cost, then one monthly figure with its range.

| Before | After |
|---|---|
| ![First version: a grey line, then a table](screenshots/e-top-b.png) | ![Second version: the driver sentence, then one monthly figure](screenshots/e-top-a.png) |

Two calculation bugs were also fixed: with your own key, the monthly total left out the provider's bill, and calibration gave every block the same token counts.

### Iteration 2: check it against 6 real runs in Sim

I ran an email-sorting agent 6 times in Sim (gemini-3.5-flash-lite, my own key, free plan) and compared every number with the estimate.

- The total was right (+4%), **but for the wrong reason**: Sim's base fee is 97% of this agent's cost.
- The model's part was off by 120%, because the answer length was guessed (120 tokens). Real answers ran from 22 to 90 tokens: urgent emails get a summary, the others don't.

| Before | After | Why |
|---|---|---|
| One guessed answer length | A short answer and a long answer, with the share of inputs that get the long one | Answer length depends on the branch the model takes |
| Calibrate on 1 real run | Paste 3 to 5 runs, one per line; their average is used | One run still left a 47% error |
| Range: ±10% around one run | From the cheapest to the dearest real run | 5 of 6 real runs fell outside the old range |
| Nothing on failed runs | A note: failed runs are charged too | Seen in the logs |
| Model cost read from Sim's logs | A note: check the provider's bill | Sim logs it as $0 with your own key |

| Before | After |
|---|---|
| ![One answer length, guessed](screenshots/v3-block-b.png) | ![A short and a long answer, from the real runs](screenshots/v3-block-a.png) |
| ![Calibrated on one run: a range too narrow](screenshots/v3-res-b.png) | ![Calibrated on 6 runs: a range that holds them, plus two notes](screenshots/v3-res-a.png) |

| Error vs the 6 real runs | Iteration 1 | Iteration 2 |
|---|---|---|
| Total cost per run | +4% | **0%** |
| Answer length | +177% | **−17%** |
| Model cost (provider bill) | +120% | **−9%** |
| Real runs inside the range | 1 of 6 | **6 of 6** |

To be transparent: the answer lengths in iteration 2 were set from these same 6 runs, so these figures aren't an independent test yet.

## 3. Proposed solution

**A pre-deploy cost check next to the Deploy button**: before an agent goes live, show what it will cost per month and what drives that cost.

![The working prototype, full page](screenshots/v3-full.png)

**What it shows**

1. **What drives the cost**, in one sentence: for example "The base fee is 95% of the cost: the number of runs matters more than the model."
2. **Cost per month**, with a range and the cost per run.
3. **What if**: volume doubles, every block on the cheapest model, loop iterations halved (only when there is a loop).
4. **Cost per run, by line**: base fee, each model block, paid tools.
5. **With your own key**, two bills shown together: Sim credits and the provider's dollars.
6. **Plan fit**: the share of the monthly credits it uses, with a warning on Free when hosted models won't run.
7. **A 5-line summary** the builder can copy for the budget owner.

**Two modes**

- **Estimate**, with no run: from the workflow's blocks, the prompt and input length (1 token ≈ 4 characters), tool-call turns, loops and the share of runs that reach each block.
- **Calibrated**: from the real token counts of 3 to 5 runs, which Sim already records in its logs.

**How it fits Sim's code**

- The pricing rules already exist in Sim's open-source code: the base fee, the credit value and the model price table (`apps/sim/providers/models.ts`, `apps/sim/lib/billing/constants.ts`).
- The workflow already holds the blocks, models, prompts and loops, so the estimate needs no new data from the user beyond monthly volume.
- The calculation is pure functions, covered by 14 tests against worked examples and the 6 real runs.

**Out of scope for this PR**

- Retries and fallback models (not documented).
- The weekly credit allowance (only monthly credits are counted).
- Prices are a dated snapshot; in Sim they would read the live price table.

## 4. Let's talk

I'd love to walk you through it and hear how your team thinks about cost before deploy. **Open to a 15-minute call** whenever suits you.

- **Book a call:** [to complete: booking link]
- **Or reply here**, or reach me on GitHub: [@fnnysimon](https://github.com/fnnysimon)

— Fanny

---

*Unaffiliated proposal, based on Sim's public pricing docs and open-source code. Figures measured on 2026-11-25.*
