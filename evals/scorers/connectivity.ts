import type { EvalScorer } from "braintrust";
import type { AgentOutput } from "./schema";
import type { GoldenTestCase } from "../buildMessages";
import { needsArrows } from "./needs";

// Words that strongly imply the user wants a connected graph. We look for
// these in the prompt before deciding the scorer applies. If you find a
// failure case where the scorer should fire but doesn't, add the keyword
// here.
// Whole words only, and "next to" is about placement, not connection.
const CONNECTED_HINTS =
  /\b(flow\w*|sequence|between|from|(?<!next )to|pipeline|chain|process|connect\w*|routes?)\b/;

const SHAPE_TYPES = new Set(["rectangle", "ellipse", "diamond"]);

export const connectivityScorer: EvalScorer<
  GoldenTestCase,
  AgentOutput,
  GoldenTestCase
> = ({ output, input, expected }) => {
  const prompt = (input?.input ?? "").toLowerCase();
  // Modify cases start with unbound seed arrows, so the prompt wording alone
  // (e.g. "rename the Process box") must not trigger this. Judge them only
  // when the case asks for new connections.
  const applies = input?.seed ? needsArrows(expected) : CONNECTED_HINTS.test(prompt);
  if (!applies) return null;

  const elements = (output.elements ?? []) as Record<string, unknown>[];
  const shapes = elements.filter(
    (el) => typeof el?.type === "string" && SHAPE_TYPES.has(el.type as string),
  );
  if (shapes.length < 2) return null;

  // Build an undirected adjacency map keyed by shape id. Arrows contribute
  // an edge in both directions (we don't care about arrow direction for
  // reachability, just whether the shapes are connected at all).
  const adj = new Map<string, Set<string>>();
  for (const shape of shapes) {
    if (typeof shape.id === "string") adj.set(shape.id, new Set());
  }

  for (const el of elements) {
    if (el?.type !== "arrow") continue;
    const start = (el.startBinding as { elementId?: string } | null | undefined)
      ?.elementId;
    const end = (el.endBinding as { elementId?: string } | null | undefined)
      ?.elementId;
    // Only count arrows whose BOTH endpoints land on shapes we know about.
    // Floating arrows don't contribute to connectivity (they can't, there's
    // nothing to connect to).
    if (!start || !end || start === end) continue;
    if (adj.has(start) && adj.has(end)) {
      adj.get(start)!.add(end);
      adj.get(end)!.add(start);
    }
  }

  // BFS over every component and keep the largest, so the score doesn't
  // depend on which shape happens to be listed first.
  const seen = new Set<string>();
  let largest = 0;
  for (const root of adj.keys()) {
    if (seen.has(root)) continue;
    const before = seen.size;
    seen.add(root);
    const queue = [root];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const next of adj.get(cur) ?? []) {
        if (!seen.has(next)) {
          seen.add(next);
          queue.push(next);
        }
      }
    }
    largest = Math.max(largest, seen.size - before);
  }

  return {
    name: "Connectivity",
    score: largest / shapes.length,
    metadata: { reachable: largest, total: shapes.length },
  };
};
