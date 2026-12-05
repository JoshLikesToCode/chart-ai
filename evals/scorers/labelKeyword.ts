import type { EvalScorer } from "braintrust";
import type { AgentOutput } from "./schema";
import type { GoldenTestCase } from "../buildMessages";

const TEXT_FIELDS = ["text", "label"] as const;

function collectText(output: AgentOutput): string {
  const parts: string[] = [output.text ?? ""];
  for (const el of output.elements) {
    if (!el || typeof el !== "object") continue;
    const e = el as Record<string, unknown>;
    for (const field of TEXT_FIELDS) {
      const v = e[field];
      if (typeof v === "string") parts.push(v);
    }
  }
  return parts.join(" ").toLowerCase();
}

export const labelKeywordScorer: EvalScorer<
  GoldenTestCase,
  AgentOutput,
  GoldenTestCase
> = ({ output, expected }) => {
  const keywords = expected?.expectedKeywords;
  if (!keywords || keywords.length === 0) {
    return null;
  }

  const haystack = collectText(output);
  const matched: string[] = [];
  const missing: string[] = [];

  for (const kw of keywords) {
    if (haystack.includes(kw.toLowerCase())) {
      matched.push(kw);
    } else {
      missing.push(kw);
    }
  }

  return {
    name: "LabelKeywords",
    score: matched.length / keywords.length,
    metadata: { matched, missing, total: keywords.length },
  };
};
