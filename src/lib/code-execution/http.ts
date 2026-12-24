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
    const fields = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
    const detail = [fields.message, fields.error].find((value) => typeof value === "string") ?? `HTTP ${res.status}`;
    throw new CodeExecutionError("unavailable", `Provider returned ${res.status}: ${detail}`, res.status);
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
