import { createHash } from "crypto";

/**
 * Hook patterns condensed from current headline/hook testing: each gives the
 * writer a concrete opening move instead of a generic lede.
 */
export type Hook = {
  id: string;
  name: string;
  article: string;
  social: string;
};

export const HOOKS: readonly Hook[] = [
  {
    id: "unexpected",
    name: "Unexpected outcome",
    article:
      "Lead with the routine thing everyone expects, then the result that broke it. Keep the surprise truthful and in the first sentence.",
    social: "Expectation, then the twist that actually happened.",
  },
  {
    id: "missing",
    name: "Missing piece",
    article:
      "State the result people already know, then name the one thing left out of the conversation. Pay it off within two paragraphs.",
    social: "What everyone reports vs the detail nobody mentions.",
  },
  {
    id: "contrarian",
    name: "Counterintuitive read",
    article:
      "Challenge the default assumption in one sentence, then give the condition under which your read holds. No contrarianism without a caveat.",
    social: "The accepted take is wrong here — and why, in one line.",
  },
  {
    id: "number",
    name: "Number that carries the story",
    article:
      "Open on the single number that changes the meaning of the story, then explain what it measures and what it does not.",
    social: "One figure + what it means in plain terms.",
  },
  {
    id: "speed",
    name: "Time/effort shift",
    article:
      "Frame how fast something moved — a decision, a collapse, a rollout — and what that pace implies for the people affected.",
    social: "How quickly this changed, and who feels it first.",
  },
  {
    id: "cost",
    name: "Cost of a mistake",
    article:
      "Name the mistake or misread, then the concrete cost attached to it. Stay factual; no scolding.",
    social: "The mistake, then the bill that follows it.",
  },
  {
    id: "without",
    name: "Gain without the pain",
    article:
      "Describe the outcome someone wants without the step everyone assumes is required, and be precise about what replaces it.",
    social: "The result, minus the painful part people dread.",
  },
  {
    id: "question",
    name: "Diagnostic question",
    article:
      "Ask the question readers are actually asking, answer it directly in the second sentence, then show the evidence.",
    social: "The question on everyone's mind, answered straight.",
  },
  {
    id: "detail",
    name: "Concrete detail",
    article:
      "Open on one specific, human detail from the source — a place, a quote fragment, a figure — then widen to the stakes.",
    social: "Start on a small, real detail that opens the story.",
  },
  {
    id: "change",
    name: "What changed",
    article:
      "Say plainly what changed, when, and who notices first. Avoid framing it as an era or a turning point.",
    social: "What changed, and who notices before everyone else.",
  },
] as const;

export function pickHook(seed: string): Hook {
  const hash = createHash("sha256").update(seed || "hook").digest();
  return HOOKS[hash.readUInt32BE(0) % HOOKS.length]!;
}

export function hookBrief(seed: string) {
  const hook = pickHook(seed);
  return {
    id: hook.id,
    name: hook.name,
    article: hook.article,
    social: hook.social,
  };
}
