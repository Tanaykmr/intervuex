import { describe, expect, it } from "vitest";
import {
  createJudge0Provider,
  JUDGE0_DEFAULT_LANGUAGE_IDS,
  judge0AuthHeaders,
  parseJudge0LanguageIds,
} from "./judge0";
import { b64, fetchMock, hangingFetch, jsonResponse } from "./test-utils";
import { SUPPORTED_LANGUAGES } from "./types";

const accepted = (stdout: string) => ({
  stdout: b64(stdout),
  stderr: null,
  compile_output: null,
  message: null,
  exit_code: 0,
  status: { id: 3, description: "Accepted" },
});

describe("judge0 adapter", () => {
  it("maps every editor language to a Judge0 language id", () => {
    expect(Object.keys(JUDGE0_DEFAULT_LANGUAGE_IDS).sort()).toEqual([...SUPPORTED_LANGUAGES].sort());
  });

  it("posts base64 source with limits to a self-hosted instance and decodes the output", async () => {
    const fetch = fetchMock(jsonResponse(accepted("héllo\n")));
    const provider = createJudge0Provider({ url: "http://judge0:2358/", apiKey: "secret", fetch });

    const result = await provider.execute({ language: "go", code: "package main" });

    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(
      "http://judge0:2358/submissions?base64_encoded=true&wait=true&fields=token,stdout,stderr,compile_output,message,status,exit_code"
    );
    expect(init?.headers).toEqual({ "Content-Type": "application/json", "X-Auth-Token": "secret" });
    expect(JSON.parse(init?.body as string)).toEqual({
      language_id: 95,
      source_code: b64("package main"),
      cpu_time_limit: 5,
      wall_time_limit: 10,
    });
    expect(result).toEqual({ status: "success", stdout: "héllo\n", stderr: "", compileOutput: "", exitCode: 0, message: undefined });
  });

  it("uses RapidAPI headers for the RapidAPI host", () => {
    expect(judge0AuthHeaders("https://judge0-ce.p.rapidapi.com", "k")).toEqual({
      "X-RapidAPI-Key": "k",
      "X-RapidAPI-Host": "judge0-ce.p.rapidapi.com",
    });
    expect(judge0AuthHeaders("https://judge0-ce.p.sulu.sh", "k")).toEqual({ Authorization: "Bearer k" });
    expect(judge0AuthHeaders("http://localhost:2358", undefined)).toEqual({});
  });

  it("sends RapidAPI headers on the request", async () => {
    const fetch = fetchMock(jsonResponse(accepted("1")));
    await createJudge0Provider({ url: "https://judge0-ce.p.rapidapi.com", apiKey: "k", fetch }).execute({
      language: "javascript",
      code: "console.log(1)",
    });
    expect(fetch.mock.calls[0][1]?.headers).toMatchObject({ "X-RapidAPI-Host": "judge0-ce.p.rapidapi.com", "X-RapidAPI-Key": "k" });
    expect(JSON.parse(fetch.mock.calls[0][1]?.body as string).language_id).toBe(93);
  });

  it("applies language id overrides", async () => {
    expect(parseJudge0LanguageIds("go=60, python=71,ruby=72,java=abc")).toEqual({ go: 60, python: 71 });
    const fetch = fetchMock(jsonResponse(accepted("")));
    await createJudge0Provider({ url: "http://j", fetch, languageIds: { python: 71 } }).execute({ language: "python", code: "" });
    expect(JSON.parse(fetch.mock.calls[0][1]?.body as string).language_id).toBe(71);
  });

  it("maps compilation errors", async () => {
    const fetch = fetchMock(
      jsonResponse({ compile_output: b64("Main.java:1: error"), status: { id: 6, description: "Compilation Error" }, exit_code: null })
    );
    const result = await createJudge0Provider({ url: "http://j", fetch }).execute({ language: "java", code: "x" });
    expect(result).toMatchObject({ status: "compile_error", compileOutput: "Main.java:1: error", exitCode: null });
  });

  it("maps runtime errors with the status description", async () => {
    const fetch = fetchMock(
      jsonResponse({ stderr: b64("boom"), status: { id: 11, description: "Runtime Error (NZEC)" }, exit_code: 1 })
    );
    const result = await createJudge0Provider({ url: "http://j", fetch }).execute({ language: "python", code: "x" });
    expect(result).toMatchObject({ status: "runtime_error", stderr: "boom", exitCode: 1, message: "Runtime Error (NZEC)" });
  });

  it("maps time limit exceeded", async () => {
    const fetch = fetchMock(jsonResponse({ status: { id: 5, description: "Time Limit Exceeded" } }));
    const result = await createJudge0Provider({ url: "http://j", fetch }).execute({ language: "cpp", code: "x" });
    expect(result.status).toBe("timeout");
  });

  it("treats Judge0 internal errors as provider failures", async () => {
    const fetch = fetchMock(jsonResponse({ message: b64("No such file"), status: { id: 13, description: "Internal Error" } }));
    await expect(createJudge0Provider({ url: "http://j", fetch }).execute({ language: "cpp", code: "x" })).rejects.toMatchObject({
      kind: "unavailable",
      message: expect.stringContaining("Internal Error"),
    });
  });

  it("surfaces auth failures", async () => {
    const fetch = fetchMock(jsonResponse({ message: "You are not subscribed to this API." }, 403));
    await expect(createJudge0Provider({ url: "http://j", fetch }).execute({ language: "go", code: "x" })).rejects.toMatchObject({
      kind: "unavailable",
      message: expect.stringContaining("403"),
    });
  });

  it("polls by token when the instance does not wait", async () => {
    const fetch = fetchMock(
      jsonResponse({ token: "abc" }, 201),
      jsonResponse({ token: "abc", status: { id: 2, description: "Processing" } }),
      jsonResponse({ token: "abc", ...accepted("done") })
    );
    const result = await createJudge0Provider({ url: "http://j", fetch, pollIntervalMs: 1 }).execute({
      language: "typescript",
      code: "x",
    });
    expect(result.stdout).toBe("done");
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(fetch.mock.calls[1][0]).toBe(
      "http://j/submissions/abc?base64_encoded=true&fields=token,stdout,stderr,compile_output,message,status,exit_code"
    );
    expect(fetch.mock.calls[1][1]?.method).toBe("GET");
  });

  it("falls back to polling when the instance rejects wait=true", async () => {
    const fetch = fetchMock(
      jsonResponse({ error: "wait not allowed" }, 400),
      jsonResponse({ token: "abc" }, 201),
      jsonResponse({ token: "abc", ...accepted("async") }),
      jsonResponse({ token: "def" }, 201),
      jsonResponse({ token: "def", ...accepted("again") })
    );
    const provider = createJudge0Provider({ url: "http://j", fetch, pollIntervalMs: 1 });

    expect((await provider.execute({ language: "python", code: "x" })).stdout).toBe("async");
    expect(fetch.mock.calls[0][0]).toContain("wait=true");
    expect(fetch.mock.calls[1][0]).toContain("wait=false");
    expect(fetch.mock.calls[1][1]?.body).toBe(fetch.mock.calls[0][1]?.body);

    expect((await provider.execute({ language: "python", code: "y" })).stdout).toBe("again");
    expect(fetch.mock.calls[3][0]).toContain("wait=false");
    expect(fetch).toHaveBeenCalledTimes(5);
  });

  it("does not retry other 400 responses", async () => {
    const fetch = fetchMock(jsonResponse({ language_id: ["language with id 999 doesn't exist"] }, 400));
    await expect(createJudge0Provider({ url: "http://j", fetch }).execute({ language: "go", code: "x" })).rejects.toMatchObject({
      kind: "unavailable",
      status: 400,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it("times out while polling", async () => {
    const fetch = fetchMock(...Array.from({ length: 50 }, () => jsonResponse({ token: "abc", status: { id: 1, description: "In Queue" } })));
    await expect(
      createJudge0Provider({ url: "http://j", fetch, pollIntervalMs: 5, timeoutMs: 40 }).execute({ language: "go", code: "x" })
    ).rejects.toMatchObject({ kind: "timeout" });
  });

  it("aborts a hanging request after the timeout", async () => {
    const fetch = hangingFetch();
    await expect(
      createJudge0Provider({ url: "http://j", fetch, timeoutMs: 30 }).execute({ language: "go", code: "x" })
    ).rejects.toMatchObject({ kind: "timeout" });
    expect(fetch.mock.calls[0][1]?.signal?.aborted).toBe(true);
  });
});
