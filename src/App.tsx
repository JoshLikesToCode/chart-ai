import { useState, useCallback, useRef, useEffect } from "react";
import { useAgent } from "agents/react";
import { useAgentChat } from "@cloudflare/ai-chat/react";
import {
  CaptureUpdateAction,
  convertToExcalidrawElements,
  newElementWith,
} from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import Canvas from "./components/Canvas";
import ChatPanel from "./components/chat/ChatPanel";
import { serializeCanvasState } from "./context/canvas-state";
import { stripNulls, toSkeletons } from "./context/to-skeleton";
import { findOverlaps } from "./context/overlaps";
import "./App.css";

const sessionId = crypto.randomUUID();

export default function App() {
  const [excalidrawAPI, setExcalidrawAPI] =
    useState<ExcalidrawImperativeAPI | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  // Track which tool calls have been already applied to the canvas
  // so we don't apply the same elements twice as messages re-render
  const exclalidrawAPIRef = useRef<ExcalidrawImperativeAPI | null>(null);
  useEffect(() => {
    exclalidrawAPIRef.current = excalidrawAPI;
  }, [excalidrawAPI]);

  const handleApiReady = useCallback((api: ExcalidrawImperativeAPI) => {
    setExcalidrawAPI(api);
  }, []);

  const agent = useAgent({ agent: "design-agent", name: sessionId });
  const { messages, sendMessage, status } = useAgentChat({
    agent,
    onToolCall: async ({ toolCall, addToolOutput }) => {
      // These run on the server, so the client must not send them a result
      if (
        toolCall.toolName === "searchWeb" ||
        toolCall.toolName === "searchKnowledge"
      )
        return;
      const api = exclalidrawAPIRef.current;
      if (!api) {
        addToolOutput({
          toolCallId: toolCall.toolCallId,
          output: { error: "Excalidraw API not ready" },
        });
        return;
      }
      if (toolCall.toolName === "queryCanvas") {
        addToolOutput({
          toolCallId: toolCall.toolCallId,
          output: {
            summary: serializeCanvasState(api.getSceneElements() as any),
          },
        });
        return;
      }
      if (toolCall.toolName === "addElements") {
        const { elements } = toolCall.input as any;
        const scene = api.getSceneElements();
        // Rewrite labels/arrows into Excalidraw's skeleton format so they bind
        const { skeletons, existingIds } = toSkeletons(elements, scene);
        const converted = convertToExcalidrawElements(skeletons, {
          regenerateIds: false,
        });
        // Shapes already on the canvas that new arrows bind to come back
        // updated (with the arrow in boundElements); swap them into the scene
        const updated = new Map(
          converted.filter((el) => existingIds.has(el.id)).map((el) => [el.id, el]),
        );
        const newOnes = converted.filter((el) => !existingIds.has(el.id));
        const nxt = [...scene.map((el) => updated.get(el.id) ?? el), ...newOnes];
        api.updateScene({
          elements: nxt,
          captureUpdate: CaptureUpdateAction.IMMEDIATELY,
        });
        // Scroll to the new elements so the user can see them
        api.scrollToContent(nxt, { fitToContent: true });
        addToolOutput({
          toolCallId: toolCall.toolCallId,
          // tell the LLM how many we added, and which ones collide so it can fix them
          output: { added: newOnes.length, overlaps: findOverlaps(nxt) },
        });
        return;
      }
      if (toolCall.toolName === "updateElements") {
        const { elements: updates } = toolCall.input as any;
        const byId = new Map(updates.map((u: any) => [u.id, u.fields]));
        const nxt = api.getSceneElements().map((el) => {
          const fields = byId.get(el.id);
          return fields && Object.keys(fields).length > 0
            ? newElementWith(el, stripNulls(fields as any))
            : el;
        });
        api.updateScene({
          elements: nxt,
          captureUpdate: CaptureUpdateAction.IMMEDIATELY,
        });
        addToolOutput({
          toolCallId: toolCall.toolCallId,
          output: { updated: byId.size }, // tell the LLM we updated x amount of elements
        });
        return;
      }
      if (toolCall.toolName === "removeElements") {
        const { ids } = toolCall.input as any;
        const remove = new Set(ids);
        const nxt = api.getSceneElements().filter((el) => !remove.has(el.id));
        api.updateScene({
          elements: nxt,
          captureUpdate: CaptureUpdateAction.IMMEDIATELY,
        });
        addToolOutput({
          toolCallId: toolCall.toolCallId,
          output: { removed: remove.size }, // tell the LLM we removed x amount of elements
        });
        return;
      }
    },
  });

  return (
    <div className={`app ${theme}`}>
      <div className="canvas-container">
        <Canvas onApiReady={handleApiReady} onThemeChange={setTheme} />
      </div>
      <ChatPanel
        messages={messages}
        sendMessage={sendMessage}
        status={status}
      />
    </div>
  );
}
