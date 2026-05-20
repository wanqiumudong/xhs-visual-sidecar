#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema
} from "@modelcontextprotocol/sdk/types.js";
import {
  clearSessionArtifacts,
  getRecentContext,
  getWindowInfo,
  launchXhs,
  observeXhs,
  scrollXhs
} from "./window-tools.js";

const server = new Server(
  {
    name: "xhs-visual-sidecar",
    version: "0.1.0"
  },
  {
    capabilities: {
      tools: {}
    }
  }
);

function textBlock(value) {
  return {
    type: "text",
    text: typeof value === "string" ? value : JSON.stringify(value, null, 2)
  };
}

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "launch_xhs_app",
      description: "Launch the Microsoft Store / Tencent App Store Xiaohongshu app and return window metadata when available.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false
      }
    },
    {
      name: "xhs_window_info",
      description: "Find the visible Xiaohongshu window and return its title, process and rectangle. Does not take a screenshot.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false
      }
    },
    {
      name: "observe_xhs",
      description: "Capture only the Xiaohongshu window, optionally run local OCR, return recent metadata and the PNG image for visual analysis.",
      inputSchema: {
        type: "object",
        properties: {
          includeImage: {
            type: "boolean",
            description: "Return the captured PNG as an MCP image content block. Defaults to true."
          }
        },
        additionalProperties: false
      }
    },
    {
      name: "scroll_xhs",
      description: "Send a limited mouse-wheel scroll to the Xiaohongshu window only. Does not click or open notes.",
      inputSchema: {
        type: "object",
        properties: {
          direction: {
            type: "string",
            enum: ["up", "down"],
            description: "Scroll direction."
          },
          amount: {
            type: "integer",
            minimum: 1,
            maximum: 3,
            description: "Small scroll amount, clamped to 1-3."
          }
        },
        additionalProperties: false
      }
    },
    {
      name: "get_recent_context",
      description: "Return recent observation metadata for continuity across chat turns. Images are not returned by this tool.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false
      }
    },
    {
      name: "clear_session_artifacts",
      description: "Clear temporary session screenshots and context logs under artifacts/session.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false
      }
    }
  ]
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const args = request.params.arguments || {};

  switch (request.params.name) {
    case "launch_xhs_app":
      return { content: [textBlock(await launchXhs())] };
    case "xhs_window_info":
      return { content: [textBlock(await getWindowInfo())] };
    case "observe_xhs": {
      const result = await observeXhs({ includeImage: args.includeImage !== false });
      const content = [textBlock({ ok: result.ok, frame: result.frame, capture: result.capture })];
      content.push(...result.content);
      return { content };
    }
    case "scroll_xhs":
      return {
        content: [
          textBlock(
            await scrollXhs({
              direction: args.direction,
              amount: args.amount
            })
          )
        ]
      };
    case "get_recent_context":
      return { content: [textBlock(await getRecentContext())] };
    case "clear_session_artifacts":
      return { content: [textBlock(await clearSessionArtifacts())] };
    default:
      throw new Error(`Unknown tool: ${request.params.name}`);
  }
});

const transport = new StdioServerTransport();
await server.connect(transport);
