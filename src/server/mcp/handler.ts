import "server-only";
import { createMcpHandler } from "mcp-handler";
import type { Ctx } from "@/server/domain/context";
import { registerReadTools } from "@/server/mcp/read-tools";

/** Summit's MCP server for one user's request. Stateless: built per request. */
export function mcpHandler(ctx: Ctx) {
  return createMcpHandler((server) => registerReadTools(server, ctx), {
    serverInfo: { name: "Summit", version: "0.1.0" },
  });
}
