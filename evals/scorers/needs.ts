import type { GoldenTestCase } from "../buildMessages";

// When a scorer finds nothing to judge it normally returns null, and
// Braintrust leaves null out of the average. That's wrong if the case
// REQUIRED the thing: drawing no arrows at all must score 0, not "skipped".
// These read the golden case's expectedCharacteristics to decide.

const lines = (tc?: GoldenTestCase) => tc?.expectedCharacteristics ?? [];

// Does this case require the agent to draw (new) arrows or connections?
export function needsArrows(tc?: GoldenTestCase): boolean {
  // Modify cases already have arrows in the seed. Only count ones the case
  // explicitly asks to be added ("1 new arrow", "API now connects to Cache").
  const re = tc?.seed ? /\bnew (arrow|connection)|\bconnects?\b/i : /arrow|connect/i;
  return lines(tc).some((c) => re.test(c));
}

// Does this case require the agent to draw (new) shapes?
export function needsShapes(tc?: GoldenTestCase): boolean {
  const re = /\b(rectangles?|boxes|box|ellipses?|circles?|squares?|diamonds?)\b/i;
  return !tc?.seed && lines(tc).some((c) => re.test(c));
}
