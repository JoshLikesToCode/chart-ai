import { addElements } from "./tools/add-elements";
import { updateElements } from "./tools/update-elements";
import { removeElements } from "./tools/remove-elements";
import { queryCanvas } from "./tools/query-canvas";
import { makeSearchWeb } from "./tools/search-web";

export function buildTools(env: { TAVILY_API_KEY?: string }) {
  return {
    addElements,
    updateElements,
    removeElements,
    queryCanvas,
    searchWeb: makeSearchWeb(env.TAVILY_API_KEY ?? ""),
  };
}
