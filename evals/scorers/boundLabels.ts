import type { EvalScorer } from "braintrust";
import type { AgentOutput } from "./schema";
import type { GoldenTestCase } from "../buildMessages";
import { needsShapes } from "./needs";

const SHAPE_TYPES = new Set(["rectangle", "ellipse", "diamond"]);

export const boundLabelsScorer: EvalScorer<
  GoldenTestCase,
  AgentOutput,
  GoldenTestCase
> = ({ output, expected }) => {
  const elements = (output.elements ?? []) as Record<string, unknown>[];
  // Only judge what the agent added, not the seed canvas it was handed
  const seeded = new Set<unknown>(
    (expected?.seed?.elements as { id?: string }[] | undefined)?.map((e) => e.id),
  );
  const shapes = elements.filter(
    (el) =>
      typeof el?.type === "string" &&
      SHAPE_TYPES.has(el.type as string) &&
      !seeded.has(el.id),
  );
  if (shapes.length === 0) {
    // Drawing no shapes is a failure when the case asks for them
    if (!needsShapes(expected)) return null;
    return {
      name: "BoundLabels",
      score: 0,
      metadata: { reason: "case requires shapes but none were added" },
    };
  }

  // First pass: collect every shape id that has at least one text element
  // pointing at it via containerId. Containment is what makes a label
  // "bound" (and what makes Excalidraw center it inside the shape).
  const boundLabelShapeIds = new Set<string>();
  for (const el of elements) {
    if (el?.type !== "text") continue;
    // An empty label renders nothing, so it doesn't count as labeled
    if (typeof el.text !== "string" || el.text.trim() === "") continue;
    const containerId = el.containerId;
    if (typeof containerId === "string" && containerId.length > 0) {
      boundLabelShapeIds.add(containerId);
    }
  }

  // Second pass: walk every shape and check whether it appears in the set
  // we just built. The unlabeled list goes into metadata so the dashboard
  // can show which shapes the model forgot to label.
  let labeled = 0;
  const unlabeled: string[] = [];
  for (const shape of shapes) {
    const id = typeof shape.id === "string" ? shape.id : null;
    if (id && boundLabelShapeIds.has(id)) labeled += 1;
    else unlabeled.push(id ?? "(no id)");
  }

  return {
    name: "BoundLabels",
    score: labeled / shapes.length,
    metadata: { labeled, total: shapes.length, unlabeled },
  };
};
