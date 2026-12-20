import type { EvalScorer } from "braintrust";
import type { AgentOutput } from "./schema";
import type { GoldenTestCase } from "../buildMessages";
import { needsArrows } from "./needs";

const SHAPE_TYPES = new Set(["rectangle", "ellipse", "diamond"]);

export const boundArrowsScorer: EvalScorer<
  GoldenTestCase,
  AgentOutput,
  GoldenTestCase
> = ({ output, expected }) => {
  const elements = (output.elements ?? []) as Record<string, unknown>[];
  // Only judge what the agent added, not the seed canvas it was handed
  const seeded = new Set<unknown>(
    (expected?.seed?.elements as { id?: string }[] | undefined)?.map((e) => e.id),
  );

  // Binding targets must be SHAPES. Pointing at an arrow, a text label or
  // an id that doesn't exist is a broken binding.
  const ids = new Set(
    elements
      .filter((el) => SHAPE_TYPES.has(el?.type as string))
      .map((el) => el.id)
      .filter((id): id is string => typeof id === "string"),
  );

  const arrows = elements.filter(
    (el) => el?.type === "arrow" && !seeded.has(el.id),
  );
  if (arrows.length === 0) {
    // Not drawing arrows is a failure when the case asks for them
    if (!needsArrows(expected)) return null;
    return {
      name: "BoundArrows",
      score: 0,
      metadata: { reason: "case requires arrows but none were added" },
    };
  }

  let bound = 0;
  const broken: string[] = [];
  for (const arrow of arrows) {
    // Both endpoints must be present, on shapes we know about, and on two
    // DIFFERENT shapes (an arrow from a shape to itself connects nothing).
    const start = arrow.startBinding as
      { elementId?: string } | null | undefined;
    const end = arrow.endBinding as { elementId?: string } | null | undefined;
    const ok = !!(
      start?.elementId &&
      end?.elementId &&
      ids.has(start.elementId) &&
      ids.has(end.elementId) &&
      start.elementId !== end.elementId
    );
    if (ok) bound += 1;
    else broken.push(typeof arrow.id === "string" ? arrow.id : "(no id)");
  }

  return {
    name: "BoundArrows",
    score: bound / arrows.length,
    // metadata is what shows up in the Braintrust dashboard when you click
    // a row. The list of broken arrow ids makes it easy to spot a pattern.
    metadata: { bound, total: arrows.length, broken },
  };
};
