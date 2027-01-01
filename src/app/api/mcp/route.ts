import type { Ctx } from "@/server/domain/context";
import { keyContext } from "@/server/mcp/context";
import { mcpHandler } from "@/server/mcp/handler";

// Summit's MCP server, for the Claude connector. Every request carries a
// personal access key ("Authorization: Bearer smt_…"), made in Settings >
// Connections. The server is stateless: each request is checked on its own.

function unauthorized() {
  return Response.json(
    { error: "A valid Summit access key is needed. Make one in Settings > Connections." },
    { status: 401, headers: { "WWW-Authenticate": 'Bearer realm="summit"' } },
  );
}

async function handle(request: Request): Promise<Response> {
  let ctx: Ctx | null;
  try {
    ctx = await keyContext(request.headers.get("authorization"));
  } catch (error) {
    // Never echo details: they could name server settings.
    console.error("mcp: couldn't check the key:", error instanceof Error ? error.message : error);
    return Response.json({ error: "Summit couldn't check the key." }, { status: 500 });
  }
  if (!ctx) return unauthorized();
  return mcpHandler(ctx)(request);
}

export { handle as DELETE, handle as GET, handle as POST };
