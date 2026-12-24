export const SUPPORTED_LANGUAGES = ["javascript", "typescript", "python", "java", "cpp", "go"] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export function isSupportedLanguage(value: unknown): value is SupportedLanguage {
  return typeof value === "string" && (SUPPORTED_LANGUAGES as readonly string[]).includes(value);
}

export type ExecutionStatus = "success" | "compile_error" | "runtime_error" | "timeout";

export interface ExecutionRequest {
  language: SupportedLanguage;
  code: string;
}

export interface ExecutionResult {
  status: ExecutionStatus;
  stdout: string;
  stderr: string;
  compileOutput: string;
  exitCode: number | null;
  message?: string;
}

export interface CodeExecutionProvider {
  readonly name: "piston" | "judge0";
  execute(request: ExecutionRequest): Promise<ExecutionResult>;
}

export type CodeExecutionErrorKind = "timeout" | "unavailable" | "bad_response";

export class CodeExecutionError extends Error {
  constructor(
    readonly kind: CodeExecutionErrorKind,
    message: string,
    readonly status?: number
  ) {
    super(message);
    this.name = "CodeExecutionError";
  }
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export const DEFAULT_PROVIDER_TIMEOUT_MS = 20_000;
