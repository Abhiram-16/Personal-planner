import { beforeEach, describe, expect, it, vi } from "vitest";

const keyContext = vi.fn();
vi.mock("@/server/mcp/context", () => ({ keyContext }));

const { POST } = await import("./route");

const request = (authorization?: string) =>
  new Request("https://summit.test/api/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...(authorization && { authorization }),
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} }),
  });

// Braces matter: a function returned from beforeEach runs as a cleanup after each test.
beforeEach(() => {
  keyContext.mockReset();
});

describe("/api/mcp", () => {
  it("turns away a request without a valid key", async () => {
    keyContext.mockResolvedValue(null);
    const response = await POST(request("Bearer smt_nope"));
    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toBe('Bearer realm="summit"');
    expect(keyContext).toHaveBeenCalledWith("Bearer smt_nope");
  });

  it("says only that the key couldn't be checked when the server is misconfigured", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    keyContext.mockImplementation(async () => {
      throw new Error("SUPABASE_JWT_PRIVATE_KEY is not set.");
    });
    const response = await POST(request("Bearer smt_x"));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain("SUPABASE_JWT_PRIVATE_KEY");
  });

  it("serves the tools to a valid key", async () => {
    keyContext.mockResolvedValue({ userId: "u", db: {} });
    const response = await POST(request("Bearer smt_ok"));
    expect(response.status).toBe(200);
    expect(await response.text()).toContain("get_day");
  });
});
