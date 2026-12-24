import { requestJson, trimTrailingSlash, withDeadline } from "./http";
import {
  CodeExecutionError,
  DEFAULT_PROVIDER_TIMEOUT_MS,
  SUPPORTED_LANGUAGES,
  type CodeExecutionProvider,
  type ExecutionResult,
  type FetchLike,
  type SupportedLanguage,
} from "./types";

export const JUDGE0_DEFAULT_LANGUAGE_IDS: Record<SupportedLanguage, number> = {
  javascript: 93,
  typescript: 94,
  python: 92,
  java: 91,
  cpp: 54,
  go: 95,
};

export const JUDGE0_CPU_TIME_LIMIT_S = 5;
export const JUDGE0_WALL_TIME_LIMIT_S = 10;
const POLL_INTERVAL_MS = 500;
const RESULT_FIELDS = "token,stdout,stderr,compile_output,message,status,exit_code";

const STATUS_IN_QUEUE = 1;
const STATUS_PROCESSING = 2;
const STATUS_TIME_LIMIT = 5;
const STATUS_COMPILE_ERROR = 6;

interface Judge0Submission {
  token?: string;
  stdout?: string | null;
  stderr?: string | null;
  compile_output?: string | null;
  message?: string | null;
  exit_code?: number | null;
  status?: { id: number; description: string };
}

export interface Judge0Options {
  url: string;
  apiKey?: string;
  languageIds?: Partial<Record<SupportedLanguage, number>>;
  fetch?: FetchLike;
  timeoutMs?: number;
  pollIntervalMs?: number;
}

export function parseJudge0LanguageIds(value: string | undefined): Partial<Record<SupportedLanguage, number>> {
  const ids: Partial<Record<SupportedLanguage, number>> = {};
  if (!value) return ids;
  for (const pair of value.split(",")) {
    const [key, raw] = pair.split("=").map((part) => part.trim());
    const id = Number(raw);
    if ((SUPPORTED_LANGUAGES as readonly string[]).includes(key) && Number.isInteger(id) && id > 0) {
      ids[key as SupportedLanguage] = id;
    }
  }
  return ids;
}

export function judge0AuthHeaders(url: string, apiKey: string | undefined): Record<string, string> {
  if (!apiKey) return {};
  const host = new URL(url).host;
  if (host.endsWith(".rapidapi.com")) return { "X-RapidAPI-Key": apiKey, "X-RapidAPI-Host": host };
  if (host.endsWith(".sulu.sh")) return { Authorization: `Bearer ${apiKey}` };
  return { "X-Auth-Token": apiKey };
}

const encode = (value: string) => Buffer.from(value, "utf8").toString("base64");
const decode = (value: string | null | undefined) => (value ? Buffer.from(value, "base64").toString("utf8") : "");

export function mapJudge0Submission(submission: Judge0Submission): ExecutionResult {
  const statusId = submission.status?.id;
  if (typeof statusId !== "number") {
    throw new CodeExecutionError("bad_response", "Judge0 returned an unexpected response");
  }
  const stdout = decode(submission.stdout);
  const stderr = decode(submission.stderr);
  const compileOutput = decode(submission.compile_output);
  const message = decode(submission.message) || undefined;
  const exitCode = submission.exit_code ?? null;

  if (statusId === 3 || statusId === 4) {
    return { status: "success", stdout, stderr, compileOutput, exitCode, message };
  }
  if (statusId === STATUS_TIME_LIMIT) {
    return { status: "timeout", stdout, stderr, compileOutput, exitCode, message };
  }
  if (statusId === STATUS_COMPILE_ERROR) {
    return { status: "compile_error", stdout, stderr, compileOutput, exitCode, message };
  }
  if (statusId >= 7 && statusId <= 12) {
    return {
      status: "runtime_error",
      stdout,
      stderr,
      compileOutput,
      exitCode,
      message: message ?? submission.status?.description,
    };
  }
  throw new CodeExecutionError(
    "unavailable",
    `Judge0 failed to run the submission: ${submission.status?.description ?? statusId}${message ? ` (${message})` : ""}`
  );
}

const isPending = (submission: Judge0Submission) =>
  !submission.status || submission.status.id === STATUS_IN_QUEUE || submission.status.id === STATUS_PROCESSING;

function sleep(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(new CodeExecutionError("timeout", "Code execution timed out"));
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new CodeExecutionError("timeout", "Code execution timed out"));
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

export function createJudge0Provider(options: Judge0Options): CodeExecutionProvider {
  const fetchImpl = options.fetch ?? fetch;
  const base = trimTrailingSlash(options.url);
  const headers = { "Content-Type": "application/json", ...judge0AuthHeaders(base, options.apiKey) };
  const languageIds = { ...JUDGE0_DEFAULT_LANGUAGE_IDS, ...options.languageIds };
  const timeoutMs = options.timeoutMs ?? DEFAULT_PROVIDER_TIMEOUT_MS;
  const pollIntervalMs = options.pollIntervalMs ?? POLL_INTERVAL_MS;
  let waitAllowed = true;

  const submit = (body: string, wait: boolean, signal: AbortSignal) =>
    requestJson(
      fetchImpl,
      `${base}/submissions?base64_encoded=true&wait=${wait}&fields=${RESULT_FIELDS}`,
      { method: "POST", headers, body },
      signal
    ) as Promise<Judge0Submission | null>;

  return {
    name: "judge0",
    execute: ({ language, code }) =>
      withDeadline(timeoutMs, async (signal) => {
        const body = JSON.stringify({
          language_id: languageIds[language],
          source_code: encode(code),
          cpu_time_limit: JUDGE0_CPU_TIME_LIMIT_S,
          wall_time_limit: JUDGE0_WALL_TIME_LIMIT_S,
        });

        let submission: Judge0Submission | null;
        try {
          submission = await submit(body, waitAllowed, signal);
        } catch (error) {
          const waitRejected =
            waitAllowed &&
            error instanceof CodeExecutionError &&
            error.status === 400 &&
            /wait not allowed/i.test(error.message);
          if (!waitRejected) throw error;
          waitAllowed = false;
          submission = await submit(body, false, signal);
        }

        while (submission && isPending(submission)) {
          if (!submission.token) break;
          await sleep(pollIntervalMs, signal);
          submission = (await requestJson(
            fetchImpl,
            `${base}/submissions/${encodeURIComponent(submission.token)}?base64_encoded=true&fields=${RESULT_FIELDS}`,
            { method: "GET", headers },
            signal
          )) as Judge0Submission | null;
        }

        if (!submission) throw new CodeExecutionError("bad_response", "Judge0 returned an empty response");
        return mapJudge0Submission(submission);
      }),
  };
}
