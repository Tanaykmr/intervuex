import { describe, expect, it } from "vitest";
import { resolveCodeExecutionProvider } from "./config";

describe("resolveCodeExecutionProvider", () => {
  it("is disabled when nothing is configured", () => {
    expect(resolveCodeExecutionProvider({})).toEqual({ provider: null, reason: "CODE_EXEC_PROVIDER is not set" });
  });

  it("selects piston", () => {
    expect(resolveCodeExecutionProvider({ CODE_EXEC_PROVIDER: "piston", PISTON_URL: "http://localhost:2000" }).provider?.name).toBe(
      "piston"
    );
  });

  it("selects judge0", () => {
    const resolution = resolveCodeExecutionProvider({
      CODE_EXEC_PROVIDER: "Judge0",
      JUDGE0_URL: "https://judge0-ce.p.rapidapi.com",
      JUDGE0_API_KEY: "k",
    });
    expect(resolution.provider?.name).toBe("judge0");
  });

  it.each([
    [{ CODE_EXEC_PROVIDER: "piston" }, "PISTON_URL"],
    [{ CODE_EXEC_PROVIDER: "piston", PISTON_URL: "not a url" }, "PISTON_URL"],
    [{ CODE_EXEC_PROVIDER: "judge0" }, "JUDGE0_URL"],
    [{ CODE_EXEC_PROVIDER: "judge0", JUDGE0_URL: "https://judge0-ce.p.rapidapi.com" }, "JUDGE0_API_KEY"],
    [{ CODE_EXEC_PROVIDER: "emkc" }, "Unknown"],
  ])("is disabled when misconfigured: %o", (env, reason) => {
    const resolution = resolveCodeExecutionProvider(env);
    expect(resolution.provider).toBeNull();
    expect(resolution.reason).toContain(reason);
  });
});
