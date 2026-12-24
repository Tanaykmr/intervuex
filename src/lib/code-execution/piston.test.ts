import { describe, expect, it } from "vitest";
import { createPistonProvider, PISTON_LANGUAGES, pistonExecuteUrl } from "./piston";
import { fetchMock, hangingFetch, jsonResponse } from "./test-utils";
import { CodeExecutionError, SUPPORTED_LANGUAGES } from "./types";

const okRun = { language: "python", version: "3.10.0", run: { stdout: "hi\n", stderr: "", output: "hi\n", code: 0, signal: null } };

describe("piston adapter", () => {
  it("maps every editor language to a Piston runtime", () => {
    expect(Object.keys(PISTON_LANGUAGES).sort()).toEqual([...SUPPORTED_LANGUAGES].sort());
    expect(PISTON_LANGUAGES.cpp.language).toBe("c++");
  });

  it("builds the execute URL from a base URL or an /api/v2 URL", () => {
    expect(pistonExecuteUrl("http://piston:2000")).toBe("http://piston:2000/api/v2/execute");
    expect(pistonExecuteUrl("http://piston:2000/")).toBe("http://piston:2000/api/v2/execute");
    expect(pistonExecuteUrl("https://x.dev/api/v2/")).toBe("https://x.dev/api/v2/execute");
  });

  it("posts the code with bounded timeouts and maps stdout", async () => {
    const fetch = fetchMock(jsonResponse(okRun));
    const provider = createPistonProvider({ url: "http://piston:2000", fetch });

    const result = await provider.execute({ language: "python", code: "print('hi')" });

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe("http://piston:2000/api/v2/execute");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(init?.body as string)).toEqual({
      language: "python",
      version: "*",
      files: [{ content: "print('hi')" }],
      run_timeout: 3000,
      compile_timeout: 10000,
    });
    expect(result).toEqual({ status: "success", stdout: "hi\n", stderr: "", compileOutput: "", exitCode: 0, message: undefined });
  });

  it("maps a compile failure", async () => {
    const fetch = fetchMock(
      jsonResponse({
        compile: { stdout: "", stderr: "main.cpp:1: error", output: "main.cpp:1: error", code: 1, signal: null },
        run: { stdout: "", stderr: "main.cpp:1: error", output: "main.cpp:1: error", code: 1, signal: null },
      })
    );
    const result = await createPistonProvider({ url: "http://p", fetch }).execute({ language: "cpp", code: "x" });
    expect(result.status).toBe("compile_error");
    expect(result.compileOutput).toBe("main.cpp:1: error");
    expect(result.stderr).toBe("");
  });

  it("maps a non-zero exit to a runtime error", async () => {
    const fetch = fetchMock(jsonResponse({ run: { stdout: "", stderr: "Traceback", code: 1, signal: null } }));
    const result = await createPistonProvider({ url: "http://p", fetch }).execute({ language: "python", code: "x" });
    expect(result).toMatchObject({ status: "runtime_error", stderr: "Traceback", exitCode: 1 });
  });

  it("maps a run timeout reported by Piston", async () => {
    const fetch = fetchMock(
      jsonResponse({ run: { stdout: "", stderr: "", code: null, signal: "SIGKILL", status: "TO", message: "Timeout" } })
    );
    const result = await createPistonProvider({ url: "http://p", fetch }).execute({ language: "go", code: "x" });
    expect(result).toMatchObject({ status: "timeout", message: "Timeout" });
  });

  it("surfaces Piston's error message on a 4xx", async () => {
    const fetch = fetchMock(jsonResponse({ message: "go-* runtime is unknown" }, 400));
    await expect(createPistonProvider({ url: "http://p", fetch }).execute({ language: "go", code: "x" })).rejects.toMatchObject({
      kind: "unavailable",
      message: expect.stringContaining("go-* runtime is unknown"),
    });
  });

  it("rejects an unexpected response body", async () => {
    const fetch = fetchMock(jsonResponse({ hello: "world" }));
    await expect(createPistonProvider({ url: "http://p", fetch }).execute({ language: "java", code: "x" })).rejects.toMatchObject({
      kind: "bad_response",
    });
  });

  it("wraps network failures", async () => {
    const fetch = fetchMock(new TypeError("fetch failed"));
    await expect(createPistonProvider({ url: "http://p", fetch }).execute({ language: "java", code: "x" })).rejects.toBeInstanceOf(
      CodeExecutionError
    );
  });

  it("aborts the request after the timeout", async () => {
    const fetch = hangingFetch();
    const started = Date.now();
    await expect(
      createPistonProvider({ url: "http://p", fetch, timeoutMs: 30 }).execute({ language: "javascript", code: "for(;;);" })
    ).rejects.toMatchObject({ kind: "timeout" });
    expect(Date.now() - started).toBeLessThan(1000);
    expect(fetch.mock.calls[0][1]?.signal?.aborted).toBe(true);
  });
});
