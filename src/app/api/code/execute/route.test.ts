import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CodeExecutionProvider } from "@/lib/code-execution/types";

const mocks = vi.hoisted(() => ({
  userId: "user_1" as string | null,
  participant: true,
  provider: null as CodeExecutionProvider | null,
}));

vi.mock("@clerk/nextjs/server", () => ({ auth: async () => ({ userId: mocks.userId }) }));
vi.mock("@/lib/code-execution/participant", () => ({ isCallParticipant: vi.fn(async () => mocks.participant) }));
vi.mock("@/lib/code-execution/config", () => ({
  resolveCodeExecutionProvider: () =>
    mocks.provider ? { provider: mocks.provider } : { provider: null, reason: "CODE_EXEC_PROVIDER is not set" },
}));

const execute = vi.fn<CodeExecutionProvider["execute"]>();

async function loadRoute() {
  vi.resetModules();
  return import("./route");
}

const post = (body: unknown) =>
  new Request("http://localhost/api/code/execute", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const valid = { callId: "call-123", language: "python", code: "print(1)" };

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
  mocks.userId = "user_1";
  mocks.participant = true;
  execute.mockReset();
  execute.mockResolvedValue({ status: "success", stdout: "1\n", stderr: "", compileOutput: "", exitCode: 0 });
  mocks.provider = { name: "piston", execute };
});

describe("GET /api/code/execute", () => {
  it("reports disabled when unconfigured", async () => {
    mocks.provider = null;
    const res = await (await loadRoute()).GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ enabled: false });
  });

  it("reports enabled when configured", async () => {
    expect(await (await (await loadRoute()).GET()).json()).toEqual({ enabled: true });
  });

  it("requires sign-in", async () => {
    mocks.userId = null;
    expect((await (await loadRoute()).GET()).status).toBe(401);
  });
});

describe("POST /api/code/execute", () => {
  it("runs code for a participant", async () => {
    const res = await (await loadRoute()).POST(post(valid));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ result: { status: "success", stdout: "1\n", stderr: "", compileOutput: "", exitCode: 0 } });
    expect(execute).toHaveBeenCalledWith({ language: "python", code: "print(1)" });
  });

  it("requires sign-in", async () => {
    mocks.userId = null;
    expect((await (await loadRoute()).POST(post(valid))).status).toBe(401);
    expect(execute).not.toHaveBeenCalled();
  });

  it("returns 503 when unconfigured", async () => {
    mocks.provider = null;
    const res = await (await loadRoute()).POST(post(valid));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "Code execution isn't configured" });
  });

  it("rejects non-participants", async () => {
    mocks.participant = false;
    expect((await (await loadRoute()).POST(post(valid))).status).toBe(403);
    expect(execute).not.toHaveBeenCalled();
  });

  it.each([
    ["not json", "{"],
    ["bad call id", { ...valid, callId: "../etc" }],
    ["unsupported language", { ...valid, language: "ruby" }],
    ["non-string code", { ...valid, code: 42 }],
  ])("rejects %s", async (_name, body) => {
    expect((await (await loadRoute()).POST(post(body))).status).toBe(400);
  });

  it("rejects oversized code", async () => {
    const res = await (await loadRoute()).POST(post({ ...valid, code: "x".repeat(65 * 1024) }));
    expect(res.status).toBe(413);
    const huge = await (await loadRoute()).POST(post({ ...valid, code: "x".repeat(200 * 1024) }));
    expect(huge.status).toBe(413);
    expect(execute).not.toHaveBeenCalled();
  });

  it("rate limits per user", async () => {
    const route = await loadRoute();
    for (let i = 0; i < 10; i++) expect((await route.POST(post(valid))).status).toBe(200);
    const limited = await route.POST(post(valid));
    expect(limited.status).toBe(429);
    expect(Number(limited.headers.get("Retry-After"))).toBeGreaterThan(0);
    mocks.userId = "user_2";
    expect((await route.POST(post(valid))).status).toBe(200);
  });

  it("maps provider timeouts and failures without leaking details", async () => {
    const route = await loadRoute();
    const { CodeExecutionError } = await import("@/lib/code-execution/types");
    execute.mockRejectedValueOnce(new CodeExecutionError("timeout", "Code execution timed out"));
    expect((await route.POST(post(valid))).status).toBe(504);

    execute.mockRejectedValueOnce(new CodeExecutionError("unavailable", "Provider returned 401: bad key abc123"));
    const res = await route.POST(post(valid));
    expect(res.status).toBe(502);
    expect(JSON.stringify(await res.json())).not.toContain("abc123");
  });

  it("truncates very large output", async () => {
    execute.mockResolvedValueOnce({ status: "success", stdout: "y".repeat(100_000), stderr: "", compileOutput: "", exitCode: 0 });
    const { result } = await (await (await loadRoute()).POST(post(valid))).json();
    expect(result.stdout.length).toBeLessThan(70_000);
    expect(result.stdout).toContain("output truncated");
  });
});
