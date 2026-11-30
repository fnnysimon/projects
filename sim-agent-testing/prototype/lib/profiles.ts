// V2: typical token counts per team and per model, so a builder picks
// a team and a model instead of filling in seven token fields.
//
// These are starting points, not measurements, except the "email triage"
// profile, which comes from the 6 real runs in step F. Sim already records
// tokens for every run, so in Sim these averages could come from real usage.

import type { Block } from "./estimate.ts";
import type { ModelPrice } from "./prices.ts";
import { ALL_MODELS } from "./catalog.ts";

export type Team = {
  id: string;
  label: string;
  /** What a typical agent for this team does, in a few words */
  example: string;
  /** Prompt + input sent per call, in tokens */
  promptTokens: number;
  /** Typical answer, in tokens */
  outputTokens: number;
  /** Some inputs get a longer answer */
  longAnswer: { tokens: number; sharePct: number };
  /** Extra model calls when the agent uses tools */
  toolTurns: number;
  /** true when the numbers come from real runs */
  measured?: boolean;
};

export const TEAMS: Team[] = [
  {
    id: "support",
    label: "Customer support",
    example: "Sorts a ticket and drafts a reply",
    promptTokens: 900,
    outputTokens: 180,
    longAnswer: { tokens: 400, sharePct: 25 },
    toolTurns: 1,
  },
  {
    id: "sales",
    label: "Sales",
    example: "Researches a lead and writes a first email",
    promptTokens: 1200,
    outputTokens: 250,
    longAnswer: { tokens: 500, sharePct: 20 },
    toolTurns: 2,
  },
  {
    id: "marketing",
    label: "Marketing",
    example: "Drafts a post or a newsletter section",
    promptTokens: 800,
    outputTokens: 600,
    longAnswer: { tokens: 1200, sharePct: 20 },
    toolTurns: 0,
  },
  {
    id: "product",
    label: "Product manager",
    example: "Summarises user feedback into themes",
    promptTokens: 3000,
    outputTokens: 500,
    longAnswer: { tokens: 1000, sharePct: 20 },
    toolTurns: 0,
  },
  {
    id: "design",
    label: "Designer",
    example: "Reviews UX copy and suggests fixes",
    promptTokens: 1500,
    outputTokens: 400,
    longAnswer: { tokens: 800, sharePct: 20 },
    toolTurns: 0,
  },
  {
    id: "engineering",
    label: "Engineer",
    example: "Reviews a pull request and summarises it",
    promptTokens: 4000,
    outputTokens: 500,
    longAnswer: { tokens: 1200, sharePct: 25 },
    toolTurns: 2,
  },
  {
    id: "finance",
    label: "Finance & ops",
    example: "Reads an invoice and extracts the fields",
    promptTokens: 2000,
    outputTokens: 150,
    longAnswer: { tokens: 300, sharePct: 10 },
    toolTurns: 0,
  },
  {
    id: "email",
    label: "Email triage",
    example: "Sorts client emails, summarises urgent ones",
    promptTokens: 550, // 300 prompt + 250 email, step F
    outputTokens: 25, // normal and spam: 22 to 29 tokens
    longAnswer: { tokens: 80, sharePct: 20 }, // urgent with a summary: 68 to 90 tokens
    toolTurns: 0,
    measured: true,
  },
];

/**
 * The same idea, grouped by industry: each industry's most typical agent.
 * Banking reuses the measured email triage values: the agent tested in
 * step F was a bank advisor's email triage.
 */
export const INDUSTRIES: Team[] = [
  {
    id: "tech",
    label: "Tech & SaaS",
    example: "Answers product questions from the docs",
    promptTokens: 2500,
    outputTokens: 300,
    longAnswer: { tokens: 700, sharePct: 20 },
    toolTurns: 1,
  },
  {
    id: "banking",
    label: "Banking & insurance",
    example: "Sorts client emails, summarises urgent ones",
    promptTokens: 550,
    outputTokens: 25,
    longAnswer: { tokens: 80, sharePct: 20 },
    toolTurns: 0,
    measured: true,
  },
  {
    id: "retail",
    label: "Retail & e-commerce",
    example: "Answers order and return questions",
    promptTokens: 1000,
    outputTokens: 150,
    longAnswer: { tokens: 350, sharePct: 20 },
    toolTurns: 2,
  },
  {
    id: "health",
    label: "Healthcare",
    example: "Summarises a patient message for the care team",
    promptTokens: 1200,
    outputTokens: 200,
    longAnswer: { tokens: 500, sharePct: 20 },
    toolTurns: 0,
  },
  {
    id: "legal",
    label: "Legal",
    example: "Reviews a contract clause and flags risks",
    promptTokens: 5000,
    outputTokens: 600,
    longAnswer: { tokens: 1500, sharePct: 25 },
    toolTurns: 0,
  },
  {
    id: "media",
    label: "Media & marketing",
    example: "Drafts social posts from an article",
    promptTokens: 2000,
    outputTokens: 500,
    longAnswer: { tokens: 1000, sharePct: 20 },
    toolTurns: 0,
  },
  {
    id: "logistics",
    label: "Logistics",
    example: "Extracts shipment details from emails",
    promptTokens: 800,
    outputTokens: 120,
    longAnswer: { tokens: 250, sharePct: 10 },
    toolTurns: 1,
  },
];

export type Tier = "light" | "standard" | "frontier";

const tierFromPrice = (output: number): Tier => (output <= 1.5 ? "light" : output <= 12 ? "standard" : "frontier");

/** "kie/gpt-5-6-sol", "bedrock/anthropic.claude-opus-5-5" → "gpt-5-6-sol", "claude-opus-5-5" */
const familyKey = (id: string) =>
  id
    .toLowerCase()
    .replace(/^.*\//, "")
    .replace(/^(anthropic|openai|amazon|meta|minimax|moonshotai|zai|deepseek)\./, "")
    .replace(/-v\d+(:\d+)?$/, "")
    .replace(/\./g, "-");

/**
 * Model size. A model resold by another provider (Azure, Bedrock, Vertex, kie…)
 * is sized like the original model from its family, whatever the reseller
 * charges; otherwise the size is read from the output price per 1M tokens.
 * Light models get short, routine tasks; frontier models get bigger
 * contexts and often reason before answering (billed as output).
 */
export function tierOf(m: Pick<ModelPrice, "output"> & { id?: string }): Tier {
  if (m.id && /[/.]/.test(m.id.replace(/\d\.\d/g, ""))) {
    const key = familyKey(m.id);
    const original = ALL_MODELS.find((x) => familyKey(x.id) === key && x.id !== m.id);
    if (original) return tierFromPrice(original.output);
  }
  return tierFromPrice(m.output);
}

export const TIER_FACTORS: Record<Tier, { prompt: number; output: number; label: string }> = {
  light: { prompt: 0.8, output: 0.8, label: "light model: shorter prompts and answers" },
  standard: { prompt: 1, output: 1, label: "standard model" },
  frontier: { prompt: 1.3, output: 1.8, label: "frontier model: bigger context, reasoning billed as output" },
};

export type TypicalValues = Pick<
  Block,
  "promptTokens" | "outputTokens" | "longAnswer" | "toolTurns" | "loopIterations" | "sharePct"
>;

/** The defaults for one block: the team's averages, adjusted for the model's size. */
export function typicalFor(team: Team, model: Pick<ModelPrice, "output"> & { id?: string }): TypicalValues {
  const f = TIER_FACTORS[tierOf(model)];
  return {
    promptTokens: Math.round(team.promptTokens * f.prompt),
    outputTokens: Math.round(team.outputTokens * f.output),
    longAnswer: { tokens: Math.round(team.longAnswer.tokens * f.output), sharePct: team.longAnswer.sharePct },
    toolTurns: team.toolTurns,
    loopIterations: 1,
    sharePct: 100,
  };
}

/** A V2 block: a model, plus only the values the user changed. */
export type SimpleBlock = {
  id: string;
  name: string;
  modelId: string;
  overrides: Partial<TypicalValues>;
};

export function toBlock(b: SimpleBlock, team: Team, model: Pick<ModelPrice, "output"> & { id?: string }): Block {
  return { ...typicalFor(team, model), ...b.overrides, id: b.id, name: b.name, modelId: b.modelId };
}
