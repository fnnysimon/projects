# Agent cost preview (prototype)

**Live:** [costly-silk.vercel.app](https://costly-silk.vercel.app)

**V2:** [costly-silk.vercel.app/v2](https://costly-silk.vercel.app/v2). Pick a team and a model, and the token counts are filled in. See [V2 proposition-reel](../V2%20proposition-reel/).

**V3:** [costly-silk.vercel.app/v3](https://costly-silk.vercel.app/v3). The cost preview inside a demo workspace: an entry in the Settings sidebar, where this month's bill is heading, and what each agent used over 30 days. See [V3 proposition-reel](../V3%20proposition-reel/).

Estimates what a [Sim](https://sim.ai) workflow will cost per month, and what drives that cost, before it is deployed. Built from the V2 spec in [step D](../method/D-stress-test-the-idea/), with the V3 fixes from the real runs of [step F](../method/F-check-it-against-reality/). Unaffiliated prototype.

## Run it

```
npm install
npm run dev     # http://localhost:3000
npm test        # 31 tests on the cost and usage logic
```

## Structure

| File | What it does |
|---|---|
| `lib/prices.ts` | Dated snapshot of Sim's pricing: base fee, credit value, model prices, plans |
| `lib/estimate.ts` | Pure cost logic: per run, per month, range, breakdown, driver, what-if, plan fit, summary |
| `lib/import-sim.ts` | Best-effort reader for a Sim workflow export (JSON) |
| `lib/catalog.ts` | V2: the models Sim offers, the most used first |
| `lib/profiles.ts` | V2: typical token counts per team, adjusted for the model's size |
| `lib/presets.ts` | Two examples: email triage agent and research agent |
| `lib/*.test.ts` | Tests against the worked examples of steps A and D |
| `components/agent-cost-preview.tsx` | The page (uses the logic in `lib/`) |
| `components/agent-cost-preview-v2.tsx` | The V2 page, served at `/v2` |
| `lib/usage.ts` | V3: month-end projection and 30-day usage, from usage-log rows |
| `lib/demo-usage.ts` | V3: a demo workspace with 30 days of made-up usage |
| `components/sim-workspace-v3.tsx` | The V3 page, served at `/v3` |

Everything runs in the browser; nothing is sent anywhere.
