import { addElements } from "./tools/add-elements";
import { updateElements } from "./tools/update-elements";
import { removeElements } from "./tools/remove-elements";
import { queryCanvas } from "./tools/query-canvas";
import { makeSearchWeb } from "./tools/search-web";
import { makeSearchKnowledge } from "./tools/search-knowledge";
import type { VectorEnv } from "./rag/vector-store";

export function buildTools(env: { TAVILY_API_KEY?: string } & VectorEnv) {
  return {
    addElements,
    updateElements,
    removeElements,
    queryCanvas,
    searchWeb: makeSearchWeb(env.TAVILY_API_KEY ?? ""),
    searchKnowledge: makeSearchKnowledge(env),
  };
}
