import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { resolveCodeExecutionProvider } from "@/lib/code-execution/config";
import { MAX_CODE_BYTES, MAX_OUTPUT_CHARS, MAX_REQUEST_BYTES, RUNS_PER_MINUTE } from "@/lib/code-execution/limits";
import { isCallParticipant } from "@/lib/code-execution/participant";
import { createRateLimiter } from "@/lib/code-execution/rate-limit";
import { CodeExecutionError, isSupportedLanguage, type ExecutionResult } from "@/lib/code-execution/types";

export const dynamic = "force-dynamic";

const NOT_CONFIGURED = "Code execution isn't configured";
const CALL_ID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

const limiter = createRateLimiter({ limit: RUNS_PER_MINUTE, windowMs: 60_000 });
let loggedReason: string | undefined;

function resolveProvider() {
  const resolution = resolveCodeExecutionProvider();
  if (!resolution.provider && resolution.reason !== loggedReason) {
    loggedReason = resolution.reason;
    console.warn(`[code-execution] disabled: ${resolution.reason}`);
  }
  return resolution.provider;
}

const error = (message: string, status: number, headers?: HeadersInit) =>
  NextResponse.json({ error: message }, { status, headers });

async function readBoundedText(req: Request, maxBytes: number): Promise<string | null> {
  const declared = Number(req.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) return null;
  if (!req.body) return "";

  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

const truncate = (value: string) =>
  value.length > MAX_OUTPUT_CHARS ? `${value.slice(0, MAX_OUTPUT_CHARS)}\n… output truncated` : value;

export async function GET() {
  const { userId } = await auth();
  if (!userId) return error("Sign in to run code", 401);
  return NextResponse.json({ enabled: resolveProvider() !== null });
}

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) return error("Sign in to run code", 401);

  const provider = resolveProvider();
  if (!provider) return error(NOT_CONFIGURED, 503);

  const raw = await readBoundedText(req, MAX_REQUEST_BYTES);
  if (raw === null) return error("Code is too large to run", 413);

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return error("Invalid request body", 400);
  }

  const { callId, language, code } = (body ?? {}) as Record<string, unknown>;
  if (typeof callId !== "string" || !CALL_ID_PATTERN.test(callId)) return error("Invalid call id", 400);
  if (!isSupportedLanguage(language)) return error("Unsupported language", 400);
  if (typeof code !== "string") return error("Code must be a string", 400);
  if (Buffer.byteLength(code, "utf8") > MAX_CODE_BYTES) return error("Code is too large to run", 413);

  const decision = limiter.check(userId);
  if (!decision.allowed) {
    return error("Too many runs. Try again in a moment.", 429, {
      "Retry-After": String(Math.ceil(decision.retryAfterMs / 1000)),
    });
  }

  if (!(await isCallParticipant(callId, userId))) {
    return error("Only participants of this interview can run code", 403);
  }

  try {
    const result = await provider.execute({ language, code });
    const bounded: ExecutionResult = {
      ...result,
      stdout: truncate(result.stdout),
      stderr: truncate(result.stderr),
      compileOutput: truncate(result.compileOutput),
    };
    return NextResponse.json({ result: bounded });
  } catch (err) {
    console.error(`[code-execution] ${provider.name} run failed`, err);
    if (err instanceof CodeExecutionError && err.kind === "timeout") {
      return error("Code execution timed out", 504);
    }
    return error("The code runner is unavailable right now", 502);
  }
}
