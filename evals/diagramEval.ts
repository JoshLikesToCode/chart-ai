import { readFileSync } from "node:fs";
import { join } from "node:path";
import { config } from "dotenv";
import { Eval } from "braintrust";
import { createOpenAI } from "@ai-sdk/openai";

import { runAgent } from "../src/agent-core.ts";
import { buildMessages, type GoldenTestCase } from "./buildMessages.ts";
import { schemaScorer } from "./scorers/schema.ts";
import { boundArrowsScorer } from "./scorers/boundArrows.ts";
import { boundLabelsScorer } from "./scorers/boundLabels.ts";
import { connectivityScorer } from "./scorers/connectivity.ts";
import { labelKeywordScorer } from "./scorers/labelKeyword.ts";
import { noOverlapsScorer } from "./scorers/noOverlaps.ts";
import { structureScorer } from "./scorers/structure.ts";
import { toolChoiceScorer } from "./scorers/toolChoice.ts";

config({ path: ".dev.vars" });

const openai = createOpenAI({ apiKey: process.env.OPENAI_API_KEY });
const testCases: GoldenTestCase[] = JSON.parse(
  readFileSync(join("evals", "datasets", "golden.json"), "utf-8"),
);

Eval("Chart AI", {
  data: () =>
    testCases.map((tc) => ({
      input: tc,
      expected: tc,
      metadata: {
        id: tc.id,
        difficulty: tc.difficulty,
        category: tc.category,
      },
    })),
  task: async (tc) => {
    const res = await runAgent({
      model: openai.chat("gpt-5.4-mini"),
      messages: buildMessages(tc),
      env: process.env,
      canvasState: (tc.seed?.elements ?? []) as any[],
    });
    return {
      text: res.text,
      elements: res.elements,
      toolCalls: res.toolCalls,
    };
  },
  scores: [
    schemaScorer,
    boundArrowsScorer,
    boundLabelsScorer,
    connectivityScorer,
    labelKeywordScorer,
    noOverlapsScorer,
    structureScorer,
    toolChoiceScorer,
  ],
});
