import { z } from "zod";
import { tool } from "ai";

export const queryCanvas = tool({
  description: `Query the canvas for elements. Returns an array of elements with their properties.`,
  inputSchema: z.object({}),
});
