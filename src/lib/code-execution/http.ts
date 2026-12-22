import { CodeExecutionError, type FetchLike } from "./types";

export async function requestJson(
  fetchImpl: FetchLike,
  url: string,
  init: RequestInit,
  signal: AbortSignal
): Promise<unknown> {
  let res: Response;
  try {
    res = await fetchImpl(url, { ...init, signal, cache: "no-store" });
  } catch (error) {
    if (signal.aborted) throw new CodeExecutionError("timeout", "Code execution timed out");
    throw new CodeExecutionError("unavailable", `Request failed: ${(error as Error)?.message ?? error}`);
  }

  let body: unknown = null;
  try {
    const text = await res.text();
    body = text ? JSON.parse(text) : null;
  } catch {
    if (signal.aborted) throw new CodeExecutionError("timeout", "Code execution timed out");
    body = null;
  }

  if (!res.ok) {
    const detail =
      body && typeof body === "object" && "message" in body && typeof body.message === "string"
        ? body.message
        : `HTTP ${res.status}`;
    throw new CodeExecutionError("unavailable", `Provider returned ${res.status}: ${detail}`);
  }
  return body;
}

export function withDeadline<T>(timeoutMs: number, run: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return run(controller.signal).finally(() => clearTimeout(timer));
}

export function trimTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "");
}
