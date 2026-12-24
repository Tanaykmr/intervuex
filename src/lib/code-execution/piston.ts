import { requestJson, trimTrailingSlash, withDeadline } from "./http";
import {
  CodeExecutionError,
  DEFAULT_PROVIDER_TIMEOUT_MS,
  type CodeExecutionProvider,
  type ExecutionResult,
  type FetchLike,
  type SupportedLanguage,
} from "./types";

export const PISTON_LANGUAGES: Record<SupportedLanguage, { language: string; version: string }> = {
  javascript: { language: "javascript", version: "*" },
  typescript: { language: "typescript", version: "*" },
  python: { language: "python", version: "*" },
  java: { language: "java", version: "*" },
  cpp: { language: "c++", version: "*" },
  go: { language: "go", version: "*" },
};

export const PISTON_RUN_TIMEOUT_MS = 3_000;
export const PISTON_COMPILE_TIMEOUT_MS = 10_000;

interface PistonStage {
  stdout?: string;
  stderr?: string;
  output?: string;
  code?: number | null;
  signal?: string | null;
  status?: string | null;
  message?: string | null;
}

interface PistonResponse {
  compile?: PistonStage;
  run?: PistonStage;
}

export interface PistonOptions {
  url: string;
  fetch?: FetchLike;
  timeoutMs?: number;
}

export function pistonExecuteUrl(url: string): string {
  const base = trimTrailingSlash(url);
  return /\/api\/v2$/.test(base) ? `${base}/execute` : `${base}/api/v2/execute`;
}

function stageFailed(stage: PistonStage): boolean {
  return (typeof stage.code === "number" && stage.code !== 0) || Boolean(stage.signal) || Boolean(stage.status);
}

export function mapPistonResponse(body: unknown): ExecutionResult {
  if (!body || typeof body !== "object" || !("run" in body) || !body.run || typeof body.run !== "object") {
    throw new CodeExecutionError("bad_response", "Piston returned an unexpected response");
  }
  const { compile, run } = body as PistonResponse & { run: PistonStage };

  if (compile && stageFailed(compile)) {
    return {
      status: compile.status === "TO" ? "timeout" : "compile_error",
      stdout: "",
      stderr: "",
      compileOutput: compile.output || [compile.stdout, compile.stderr].filter(Boolean).join("\n"),
      exitCode: compile.code ?? null,
      message: compile.message ?? undefined,
    };
  }

  const timedOut = run.status === "TO";
  return {
    status: timedOut ? "timeout" : stageFailed(run) ? "runtime_error" : "success",
    stdout: run.stdout ?? "",
    stderr: run.stderr ?? "",
    compileOutput: compile?.stderr ?? "",
    exitCode: run.code ?? null,
    message: run.message ?? (run.signal && !timedOut ? `Killed by ${run.signal}` : undefined),
  };
}

export function createPistonProvider(options: PistonOptions): CodeExecutionProvider {
  const fetchImpl = options.fetch ?? fetch;
  const url = pistonExecuteUrl(options.url);
  const timeoutMs = options.timeoutMs ?? DEFAULT_PROVIDER_TIMEOUT_MS;

  return {
    name: "piston",
    execute: ({ language, code }) => {
      const runtime = PISTON_LANGUAGES[language];
      return withDeadline(timeoutMs, async (signal) => {
        const body = await requestJson(
          fetchImpl,
          url,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              language: runtime.language,
              version: runtime.version,
              files: [{ content: code }],
              run_timeout: PISTON_RUN_TIMEOUT_MS,
              compile_timeout: PISTON_COMPILE_TIMEOUT_MS,
            }),
          },
          signal
        );
        return mapPistonResponse(body);
      });
    },
  };
}
