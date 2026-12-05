import type { EvalScorer } from "braintrust";
import type { AgentOutput } from "./schema";
import type { GoldenTestCase } from "../buildMessages";

const TYPE_KEYWORDS: Record<string, string[]> = {
  rectangle: ["rectangle", "rectangles", "box", "boxes"],
  ellipse: ["ellipse", "ellipses", "circle", "circles"],
  diamond: ["diamond", "diamonds"],
  arrow: ["arrow", "arrows"],
  line: ["line", "lines"],
  text: ["text", "label", "labels"],
};

type Expectation = {
  types: string[]; // counted together, e.g. "ellipses or rectangles"
  count: number;
  atLeast: boolean;
  onlyNew: boolean; // "1 new arrow": ignore seed elements
};

const typeOf = (word: string) =>
  Object.keys(TYPE_KEYWORDS).find((t) => TYPE_KEYWORDS[t]!.includes(word));

function parseExpectations(expected: string[]): Expectation[] {
  const words = Object.values(TYPE_KEYWORDS).flat().join("|");
  const re = new RegExp(
    `(at least )?\\b(\\d+)\\s+(new )?(${words})\\b(?:\\s+or\\s+(${words})\\b)?`,
    "g",
  );
  return expected.flatMap((line) =>
    [...line.toLowerCase().matchAll(re)].map((m) => ({
      types: [m[4], m[5]].filter(Boolean).map((w) => typeOf(w!)!),
      count: parseInt(m[2]!, 10),
      atLeast: !!m[1],
      onlyNew: !!m[3],
    })),
  );
}

function countByType(elements: unknown[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const el of elements) {
    if (el && typeof el === "object" && "type" in el) {
      const t = (el as { type: string }).type;
      counts[t] = (counts[t] ?? 0) + 1;
    }
  }
  return counts;
}

export const structureScorer: EvalScorer<
  GoldenTestCase,
  AgentOutput,
  GoldenTestCase
> = ({ output, expected }) => {
  const expectations = parseExpectations(
    expected?.expectedCharacteristics ?? [],
  );
  // Nothing countable to check: skip rather than report a made-up score
  if (expectations.length === 0) return null;

  if (!Array.isArray(output.elements) || output.elements.length === 0) {
    return { name: "Structure", score: 0, metadata: { reason: "no elements" } };
  }

  const seeded = new Set<unknown>(
    (expected?.seed?.elements as { id?: string }[] | undefined)?.map((e) => e.id),
  );
  const actualCounts = countByType(output.elements);
  const newCounts = countByType(
    output.elements.filter((el) => !seeded.has((el as { id?: string })?.id)),
  );

  let totalScore = 0;
  for (const { types, count, atLeast, onlyNew } of expectations) {
    const source = onlyNew ? newCounts : actualCounts;
    const actual = types.reduce((sum, t) => sum + (source[t] ?? 0), 0);
    const diff = atLeast
      ? Math.max(0, count - actual)
      : Math.abs(count - actual);
    totalScore += Math.max(0, 1 - diff / count);
  }

  return {
    name: "Structure",
    score: totalScore / expectations.length,
    metadata: { expectations, actualCounts, newCounts },
  };
};
