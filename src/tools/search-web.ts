import { z } from "zod";
import { tool } from "ai";

export function makeSearchWeb(apiKey: string) {
  return tool({
    description: `Search the web for current information. Use this when a user asks you about conext you aren't familiar with or have never heard of. Or use it if they give you a URL to reference.`,
    inputSchema: z.object({
      query: z.string(),
      maxResults: z.number().nullable(),
    }),
    execute: async ({ query, maxResults }) => {
      if (!apiKey) return { error: "No API key is configured, tell the user." };
      try {
        const response = await fetch("https://api.tavily.com/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            api_key: apiKey,
            query,
            max_results: maxResults ?? 5,
            search_depth: "basic",
          }),
        });
        if (!response.ok) {
          return {
            error: `Search API returned an error: ${response.status} ${response.statusText}`,
          };
        }
        const data = (await response.json()) as any;
        const res = (data.results ?? []).map((r: any) => ({
          title: r.title ?? "",
          content: r.content ?? "",
          url: r.url ?? "",
        }));
        return { results: res };
      } catch (err) {
        return { error: `Search API request failed: ${err}` };
      }
    },
  });
}
