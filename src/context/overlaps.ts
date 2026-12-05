// Bounding-box overlap detection for canvas elements.

type Box = {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

const SHAPES = new Set(["rectangle", "ellipse", "diamond"]);

// Shapes and standalone text can collide. Arrows and lines are meant to touch
// things, and bound labels are meant to sit inside their container.
function eligible(elements: unknown[]): Box[] {
  return (elements as any[]).filter(
    (el) =>
      el &&
      (SHAPES.has(el.type) || (el.type === "text" && !el.containerId)) &&
      [el.x, el.y, el.width, el.height].every((n) => typeof n === "number"),
  );
}

const area = (b: Box) => b.width * b.height;

const contains = (a: Box, b: Box) =>
  b.x >= a.x &&
  b.y >= a.y &&
  b.x + b.width <= a.x + a.width &&
  b.y + b.height <= a.y + a.height;

// Full containment is intentional (grouping boxes, text placed on a shape).
// Two shapes with identical bounds are stacked, so that still counts.
function nested(a: Box, b: Box) {
  const [outer, inner] = area(a) >= area(b) ? [a, b] : [b, a];
  if (!contains(outer, inner)) return false;
  return area(outer) > area(inner) || (a.type === "text") !== (b.type === "text");
}

function overlaps(a: Box, b: Box) {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height &&
    !nested(a, b)
  );
}

export function findOverlaps(elements: unknown[]): [string, string][] {
  const boxes = eligible(elements);
  const found: [string, string][] = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      if (overlaps(boxes[i]!, boxes[j]!)) found.push([boxes[i]!.id, boxes[j]!.id]);
    }
  }
  return found;
}

export function countOverlapEligiblePairs(elements: unknown[]): number {
  const n = eligible(elements).length;
  return (n * (n - 1)) / 2;
}
