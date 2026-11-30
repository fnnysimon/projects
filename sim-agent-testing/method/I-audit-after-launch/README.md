# I. Audit the solution after launch

Status: done · [Back to the method](../README.md)

**Goal:** check whether the [V2 proposal](../../V2%20proposition-reel/README.md), once shipped in Sim, would really solve the problem, and list the pain points and grey zones that remain.

**In one line:** V2 fully solves the *before* and the *why*. It solves *reliable* only with real runs, and the monthly volume the builder types stays the biggest unknown.

**The problem:** in Sim, you only see what an agent costs after it has run, so before deploying it a builder can't know what it will cost per month or what drives the bill, and the budget owner has no reliable figure to approve.

Tags: **[E]** evidence (Sim's docs and code, the 6 real runs of [step F](../F-check-it-against-reality/), the prototype's own numbers), **[A]** assumption.

---

# Part 1. Audit: is the problem solvable once the solution ships?

## Verdict

**Mostly, but not all of it.** The problem has three parts, and the solution covers them unequally.

| Part of the problem | Solved once shipped? | Why |
|---|---|---|
| **1. "What drives the bill"** | ✅ **Yes** | The driver sentence is computed from Sim's own pricing rules: the base fee vs the model, by block [E]. It does not depend on guessed tokens being exact, only on their order of magnitude. |
| **2. "What it will cost per month", for a small agent** | ✅ **Mostly** | Sim's bill was exact on 6 of 6 runs [E]. For small agents the base fee is 93% to 99% of the cost [E], so the total stays right even when the token guess is wrong (+4% total despite +120% on the model part) [E]. |
| **2b. The same, for a large agent** (frontier model, long answers, tool loops) | ⚠️ **Partly** | The model part dominates there, and that's the part guessed least well (+177% on output tokens) [E]. The page shows a wide range (engineer + claude-opus-5-5: $38 to $273 for $155 expected) [E]: honest, but hard to approve as is. |
| **3. "A reliable figure the budget owner can approve"** | ⚠️ **Only after calibration, or with Sim's averages** | Without real runs, the figure is labelled "Estimate" and the summary says so [E]. That makes it *honest*, not *reliable*. Reliability comes from 3 real runs, or from the averages job that doesn't exist yet. |

**In one line:** the solution turns "no figure" into "a figure with an honest confidence level". It fully solves the *before* and the *why*. It solves *reliable* only when real data exists, and it can't remove the biggest unknown: how many runs there will be.

## Pain points and grey zones

Ranked by how much they threaten the claim "the problem is solved".

| # | Grey zone | Why it matters | Evidence | Severity |
|---|---|---|---|---|
| 1 | **Volume is the real unknown, and the builder types it** | For small agents, cost ≈ runs × $0.005. The token logic is precise, but the multiplier is a guess. A 2× error on volume is a 2× error on the bill, far beyond ±20%. | Base fee 93–99% [E]; volume is a free input [E] | 🔴 High |
| 2 | **No Sim user has asked for the number before deploying** | On Sim's GitHub, every request found is about cost *after* the run. Users of similar products (Cursor, Figma, the OpenAI forum) do ask for a cost estimate before running, so the need is likely to reach Sim; the proposal anticipates it. It still has to be confirmed with Sim's own users. | Step B: 0 of 8 Sim issues [E]; requests on similar products, listed in the [V2 proposal](../../V2%20proposition-reel/README.md#1-problem-identified) [E] | 🟠 Medium (was High) |
| 3 | **"Reliable" isn't defined** | Nobody has said what error a budget owner accepts. ±20% is our target, not theirs. | Step B assumption 4, untested [A] | 🟠 Medium |
| 4 | **The answer length is still guessed** | It's the weakest input (+177%), and it drives large agents. Typical values per team don't fix it: 13 of 15 profiles are unmeasured, and so are the model-size factors. | Step F [E]; profiles [E] | 🟠 Medium |
| 5 | **The range is too narrow when it matters** | Only 1 of 6 real runs fell inside the range. A budget owner who sees the real cost leave the range will stop trusting the badge. | Step F [E] | 🟠 Medium |
| 6 | **Sim's averages may not be "measured" in a useful sense** | An average per model and block type mixes very different agents (a classifier and a writer on the same model). Labelling it "Measured" could overclaim. Privacy and a minimum sample also delay it. | Design in section 4 of the proposal [A] | 🟠 Medium |
| 7 | **Hidden cost lines aren't on the page** | Paid tools (search, scraping…) were removed from V2. Failed runs are charged, and retries and fallback models aren't counted. An agent that relies on paid tools would be underestimated. | Paid tools out of scope [E]; failed runs charged [E] | 🟠 Medium |
| 8 | **BYOK splits the bill and blurs the check** | With the builder's own key, Sim logs the model cost as $0. Tokens are logged, so calibration works, but nobody sees estimate vs actual dollars in one place. | Step F [E] | 🟡 Low–Med |
| 9 | **The estimate stops at Deploy** | The budget owner approves once, but prompts, models and volume change afterwards. Without "estimated vs actual" after 30 days, nobody knows if the approval still holds. | Sim notes no per-team budget caps [E] | 🟡 Low–Med |
| 10 | **One profile for the whole workflow** | The team or industry applies to every block, but a Router and an Agent in the same workflow have very different lengths. | V2 design [E] | 🟡 Low |
| 11 | **Calibrating costs runs** | 3 test runs are cheap, but on the free plan runs can fail and still be charged. It's a small cost, but a real one. | 9 failed attempts charged in step F [E] | 🟡 Low |
| 12 | **Prices move** | Model prices and the credit price change. The figure is right on the day it's computed. | Catalog snapshot dated 2026-11-30 [E] | 🟡 Low (in Sim it reads live prices) |

## What would make the problem fully solved

1. **Help with volume**, not just a field: read it from the trigger (a schedule gives the exact count; a webhook or inbox gives its last 30 days) and show the cost for a low and a high volume. → grey zone 1.
2. **Validate demand before building more:** 5 builder interviews and 2–3 budget owners. → grey zones 2 and 3.
3. **Close the loop after Deploy:** "estimated vs actual" after the first 100 runs, plus an alert when spend leaves the range. → grey zones 5 and 9.
4. **Per-block profiles** inferred from the block type and its prompt, plus paid tools put back as an optional line. → grey zones 7 and 10.

---

# Part 2. UX Discovery Report: the V2 cost preview, once shipped in Sim

## Summary

The preview serves two people: the **builder** who needs a monthly figure before deploying, and the **budget owner** who approves it. Its main job is "give me a number I can stand behind, and tell me why". V2 does the *why* and the *before* well, but the figure is only as good as the volume the builder types and the data behind the typical values. **The biggest risk is unchanged since discovery:** nobody has yet confirmed they want the number *before* the run. **Top recommendation:** test with 5 builders and 2–3 budget owners using the live prototype, and design the "estimated vs actual" loop so that a successful launch can be measured.

## 1. Discover

- **Subject:** the V2 pre-deploy cost preview, imagined as shipped in Sim next to the Deploy button. Stage: working prototype, validated on 6 real runs for one agent [E].
- **Goal for users:** a monthly figure and its main driver before going live; a figure the budget owner can approve without asking for re-work.
- **Goal for Sim:** fewer credit surprises and support tickets, faster enterprise approvals, smoother Free → paid upgrades [A].
- **Users:** builders; budget owners; secondary: Sim's sales and forward-deployed engineers who answer "how much will it cost?" [A].
- **Constraints:** Sim's cost model is public and predictable [E]; BYOK puts token costs on a second bill [E]; averages across workspaces need a privacy review [A].
- **Key questions:**
  1. Once shipped, does the figure hold up against real bills within the tolerance budget owners accept?
  2. Can builders provide the monthly volume, the input that matters most?
  3. Does the badge make the budget owner trust the figure enough, or too much?
  4. Do builders calibrate, or stop at the estimate?
  5. How will Sim know the problem is solved?

## 2. Research intake

| Source | What it tells us | Type |
|---|---|---|
| Sim's pricing docs and code ([step A](../A-understand-how-sim-charges/)) | 1 base credit per run + model tokens + hosted tools; cost only after the run; no per-block cost | [E] |
| [Step B](../B-prove-the-need/) discovery | No user asked for a pre-run estimate; 5 assumptions untested, 1 rated High | [E] |
| [Step F](../F-check-it-against-reality/), 6 real runs | Total +4%; Sim bill exact; input +8%; output +177%; model cost +120%; 1 of 6 runs inside the range; failed runs charged; BYOK cost logged as $0 | [E] |
| V2 prototype | 2 of 15 profiles measured; size factors guessed; paid tools removed; base fee 93% (support, light model) to 3% (engineer, frontier model); frontier range $38 to $273 | [E] |
| Sim's enterprise post | No numeric per-team budget caps | [E] |

**Gaps and the cheapest way to fill them:**

| What we don't know | Cheapest way to find out |
|---|---|
| Whether builders want the figure before deploying | 5 builder sessions on the live V2, think-aloud |
| What error a budget owner accepts | 2–3 budget-owner interviews with the copied summary in hand |
| Whether builders know their monthly volume | Same 5 sessions: "where would this number come from?" |
| Whether typical values are near reality for other teams | 3 runs each for support and sales in Sim (not done yet) |
| How estimates drift after Deploy | Only measurable in Sim, with the telemetry below |

## 3. Personas

Proto-personas, built from the research above, not from interviews.

**Léa, automation lead at a mid-size bank** (builder)
- **Goals:** deploy an agent quickly and get it approved first time.
- **Frustrations:** no figure before running [E]; doesn't know her monthly volume precisely [A]; doesn't want to explain tokens to her manager [A].
- **Behaviors:** builds in Sim, tests with a few real emails, sends a short note to her manager for approval [A].
- **Needs from this product:** a figure in under a minute; a summary she can paste; a way to make it more accurate cheaply.
- **Confidence:** proto-persona.

**Marc, operations manager** (budget owner)
- **Goals:** approve a monthly amount that won't be exceeded.
- **Frustrations:** figures that come with no confidence level [A]; surprises on the invoice [A].
- **Behaviors:** reads a 5-line summary, asks "what if volume doubles?", approves or pushes back [A].
- **Needs from this product:** one number, a range, how far to trust it, and what happens if things change.
- **Confidence:** proto-persona.

## 4. Jobs to be done

**Job 1 (builder):** "When **I'm about to deploy an agent**, I want to **know what it will cost per month and why**, so I can **get it approved and pick the right model**."
- Functional: monthly figure, driver, model comparison. Emotional: not being caught out later. Social: looking competent to the manager.
- Current alternatives: run it and read the logs; spreadsheet with provider prices; ask Sim's team [A].
- Pains: costs credits and time; tokens unknown before running; no per-block view [E].

**Job 2 (budget owner):** "When **a team asks me to approve an agent**, I want to **see a figure and how much to trust it**, so I can **approve without risking an overrun**."
- Functional: figure, range, confidence. Emotional: control. Social: defensible to finance.
- Current alternatives: approve a round number with a buffer; wait for a month of real usage [A].
- Pains: no confidence level; no early warning when spend drifts [A].

## 5. User journey

Léa, Job 1, with V2 shipped in Sim.

| Stage | User action | Thinking / feeling | Touchpoint | Pain point | Opportunity |
|---|---|---|---|---|---|
| Build | Finishes the workflow | "Will my manager accept this?" | Editor | — | Show the cost panel before Deploy |
| **Estimate** | Picks a team, keeps the models read from the workflow | "That was quick" | Cost panel | **Must type monthly runs; not sure of the number** [A] | Infer volume from the trigger; show low and high volume |
| Read | Sees $X, the range, the driver, an amber badge | "Can I send this?" | Badge, summary | Amber may feel like "not ready" [A] | Say plainly what turns it green, and how long it takes |
| **Calibrate** | Runs 3 test inputs, picks them from the logs | "Worth it if it's 2 minutes" | Logs → panel | Runs cost credits; may fail on the free plan [E] | One click: "use my last 3 runs" |
| Approve | Copies the summary to Marc | "I hope it holds" | Email or chat | Marc can't see the badge, only text [A] | Shareable link with the badge and range |
| **After Deploy** | — | "Was I right?" | Usage page | **No estimate vs actual** [A] | Compare after 100 runs; alert outside the range |

**Moments that matter:** the volume input (Estimate), the decision to calibrate, and the first real invoice (After Deploy). The last one decides whether the badge is trusted next time.

## 6. Insights

1. **We see** that the base fee is 93–99% of a small agent's cost [E], **which means** volume, not tokens, sets the bill, **so we should** help with volume (from the trigger) rather than refine tokens further.
2. **We see** that no user has asked for a pre-run figure [E], **which means** the need is inferred, **so we should** test with 5 builders before investing in the averages job.
3. **We see** that 1 of 6 real runs fell inside the range [E], **which means** a confident-looking range can break trust, **so we should** widen the range for unmeasured values and show estimate vs actual after Deploy.
4. **We assume** a budget owner reads text, not the panel [A], **which means** the badge is lost in a copy-paste, **so we should** keep the caution line in the summary (done) and offer a shareable link.
5. **We see** that output length depends on the branch the model takes [E], **which means** per-team values won't close the gap for large agents, **so we should** prompt calibration when the model part exceeds about half the cost.
6. **We see** that paid tools and failed runs are left out [E], **which means** some agents will be underestimated, **so we should** bring paid tools back as an optional line when the workflow uses them.

| Insight | Opportunity | Impact | Effort | Priority |
|---|---|---|---|---|
| 1 Volume sets the bill | Volume from the trigger, low/high volume | High | Medium | **P1** |
| 2 Need unproven | 5 builder + 3 owner sessions | High | Low | **P1** |
| 3 Range too narrow | Wider range when unmeasured; estimate vs actual | High | Medium | **P1** |
| 5 Output varies by branch | Ask for calibration when the model part dominates | Medium | Low | P2 |
| 6 Hidden lines | Paid tools as an optional line | Medium | Low | P2 |
| 4 Badge lost in copy | Shareable link | Medium | Medium | P3 |

## 7. Telemetry

**North star:** **share of deployed agents whose actual cost after 30 days falls within the approved range.** That is the problem solved, measured directly.

**Guardrails:**
- Time from opening the panel to the first figure stays under 60 seconds.
- Deploy rate doesn't drop (the panel must not scare people away from deploying).
- Support tickets about credits and unexpected cost don't rise.

**Events:**

| Event | Trigger | Properties | Question it answers |
|---|---|---|---|
| `cost_preview_opened` | Panel shown | `workflow_block_count`, `plan` | Do builders look before deploying? |
| `cost_estimate_shown` | First figure displayed | `source` (estimate/measured/calibrated), `profile_id`, `model_tier`, `base_fee_share`, `seconds_to_figure` | How fast, and from which source? |
| `cost_volume_set` | Volume changed | `volume_bucket`, `from_trigger` (bool) | Do builders know their volume? |
| `cost_calibration_used` | Real runs applied | `runs_count`, `delta_vs_estimate_pct` | Do they calibrate, and how far off were typical values? |
| `cost_summary_copied` | Copy clicked | `source` | Does the figure reach a budget owner? |
| `cost_estimate_vs_actual` | 30 days after Deploy (server job) | `source`, `model_tier`, `error_pct`, `within_range` (bool) | **Is the problem solved?** Which sources and profiles miss? |

**Privacy:** no prompts, inputs, answers or workspace names; volumes in buckets; errors as percentages only; aggregated per profile and model tier.

## 8. Validate

The V2 prototype exists, so it is checked against steps 3–5.

| Criterion | Status | Evidence in the design | Fix |
|---|---|---|---|
| A figure in under a minute, no tokens to know | ✅ | 2 choices, 5 controls, typical values [E] | — |
| Names the main driver | ✅ | Driver sentence, from pricing rules [E] | — |
| Says how far to trust the figure | ✅ | 3 badges; caution line in the summary [E] | — |
| Within ±20% of the real cost | ⚠️ | Yes for a small agent (+4%) [E]; unproven for large agents and 13 of 15 profiles | Measure more profiles; calibrate when the model part dominates |
| Range contains the real cost | ❌ | 1 of 6 runs in step F [E] | Wider range for unmeasured values |
| Helps with volume | ❌ | Free number field [E] | From the trigger; show low/high |
| Covers every cost line | ⚠️ | Paid tools removed; retries and fallbacks out [E] | Optional paid-tools line |
| Easy calibration | ⚠️ | Paste numbers today; in Sim: pick runs [E] | "Use my last 3 runs" |
| Holds after Deploy | ❌ | Nothing after Deploy [E] | Estimate vs actual; alert outside the range |
| Readable by the budget owner | ⏳ | Summary exists; 3-reader test not done [E] | Run the test |

**Cheapest real test:**
- **Task:** "Your manager needs a monthly figure for this agent before Friday. Get it, and send it." Use the live V2 page with an agent the participant really runs, then compare with their actual bill.
- **Participants:** 5 builders (Sim Discord, n8n or Make users) and 2–3 budget owners reading the copied summary.
- **Success signals:** 4 of 5 get a figure in under 60 seconds; 4 of 5 say they'd use it *before* deploying; budget owners would approve it, or say what's missing; the figure lands within ±20% of their real bill.

## Assumptions log

| # | Assumption | Risk if wrong | How to test it |
|---|---|---|---|
| 1 | Builders want the figure before deploying, not only after | High | 5 builder sessions |
| 2 | Builders can give a monthly volume within ±30% | High | Same sessions; compare with their real usage |
| 3 | ±20% is accurate enough for a budget owner | Medium | 2–3 owner interviews |
| 4 | Typical values for unmeasured profiles are within 2× of reality | Medium | 3 runs each for support and sales |
| 5 | An amber "Estimate" badge doesn't stop approval | Medium | Owner interviews with the summary |
| 6 | Builders will calibrate if it's one click | Medium | `cost_calibration_used` rate in Sim |
| 7 | Averages per model and block type are close to a given agent | Medium | Compare averages with calibrated agents |

## Open questions

- Who in Sim owns the "estimated vs actual" loop: billing or the workflow editor?
- Should the estimate become a spend limit, so the approved figure is enforced as well as shown?
- Is a shareable link acceptable for budget owners outside Sim, given privacy?

**Next step:** test assumptions 1 and 2 with 5 builders on the live V2 page before building more. Volume from the trigger is the first design change to explore.
