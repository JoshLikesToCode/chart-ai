import { AIChatAgent } from "@cloudflare/ai-chat";
import { convertToModelMessages /*, UIMessage */ } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { streamAgent } from "./agent-core";

interface ENV {
  OPENAI_API_KEY: string;
  TAVILY_API_KEY: string;
  UPSTASH_VECTOR_REST_URL: string;
  UPSTASH_VECTOR_REST_TOKEN: string;
}

// type CanvasStatePart = { type: "data-canvas-state"; data: { elements: any[] } };
// const extractCanvasState = (messages: UIMessage[]) => {
//   // the last message in the array is always assumed to be the user message
//   const last = messages.at(-1);
//   const part = last?.parts.find((p) => p.type === "data-canvas-state") as
//     CanvasStatePart | undefined;
//   return part?.data.elements ?? [];
// };

export class DesignAgent extends AIChatAgent<ENV> {
  async onChatMessage() {
    const openai = createOpenAI({ apiKey: this.env.OPENAI_API_KEY });
    const model = openai.chat("gpt-5.4-mini");

    // const canvasState = extractCanvasState(this.messages);
    const msgs = await convertToModelMessages(this.messages);
    const res = streamAgent({
      model,
      messages: msgs,
      env: this.env,
      // canvasState,
    });
    return res.toUIMessageStreamResponse();
  }
}
