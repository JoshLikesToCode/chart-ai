import type { ExcalidrawElement } from "@excalidraw/excalidraw/element/types";

// The model describes labels and arrows the way Excalidraw stores them
// (text with containerId, arrows with startBinding/endBinding), but
// convertToExcalidrawElements only binds them when they're written in its
// skeleton format (`label` on the container, `start`/`end` on the arrow).
// Without this, labels are skipped by the renderer and arrows float free.

const SHAPES = new Set(["rectangle", "ellipse", "diamond"]);
const LINEAR = new Set(["arrow", "line"]);

// helper function for excalidraw, since it doesn't accept null values
export function stripNulls(obj: unknown): any {
  if (Array.isArray(obj)) return obj.map(stripNulls);
  if (obj && typeof obj === "object") {
    const result: Record<string, any> = {};
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (v !== null) result[k] = stripNulls(v);
    }
    return result;
  }
  return obj;
}

function toLabel(text: any) {
  const label: Record<string, any> = { text: text.text };
  for (const k of ["fontSize", "fontFamily", "textAlign", "strokeColor"]) {
    if (text[k] !== undefined) label[k] = text[k];
  }
  return label;
}

/**
 * Convert the model's addElements input into skeletons that
 * convertToExcalidrawElements will bind correctly.
 *
 * `existingIds` are elements already on the canvas that arrows in this batch
 * bind to. They're included in the returned skeletons (so Excalidraw can bind
 * to them) and must replace their old copies in the scene afterwards.
 */
export function toSkeletons(
  inputs: any[],
  scene: readonly ExcalidrawElement[],
): { skeletons: any[]; existingIds: Set<string> } {
  const items = inputs.map((e) => stripNulls(e));
  const byId = new Map(items.map((e) => [e.id, e]));
  const sceneById = new Map(scene.map((e) => [e.id, e]));
  const existingIds = new Set<string>();
  const dropped = new Set<string>();

  // Labels: fold text elements into their container as `label`
  for (const el of items) {
    if (el.type !== "text" || !el.containerId) continue;
    const container = byId.get(el.containerId);
    if (
      container &&
      (SHAPES.has(container.type) || container.type === "arrow")
    ) {
      container.label = toLabel(el);
      dropped.add(el.id);
    } else {
      // Container is already on the canvas (or missing): keep the text as a
      // free-standing label at its own position so it still renders.
      delete el.containerId;
    }
  }

  // Shapes the model put `text` on directly: turn that into a label too
  for (const el of items) {
    if (SHAPES.has(el.type) && el.text && !el.label) {
      el.label = { text: el.text };
    }
    if (SHAPES.has(el.type)) delete el.text;
  }

  // Arrows: startBinding/endBinding -> start/end
  const bindTarget = (id: string | undefined) => {
    if (!id) return undefined;
    if (byId.has(id) && !dropped.has(id)) return { id };
    const existing = sceneById.get(id);
    if (existing && SHAPES.has(existing.type) && !existing.isDeleted) {
      existingIds.add(id);
      return { id };
    }
    return undefined;
  };
  for (const el of items) {
    if (!LINEAR.has(el.type)) continue;
    const start = bindTarget(el.startBinding?.elementId);
    const end = bindTarget(el.endBinding?.elementId);
    delete el.startBinding;
    delete el.endBinding;
    if (start) el.start = start;
    if (end) el.end = end;
  }

  const skeletons = items.filter((e) => !dropped.has(e.id));
  for (const id of existingIds) {
    skeletons.push({ ...sceneById.get(id) });
  }
  return { skeletons, existingIds };
}
