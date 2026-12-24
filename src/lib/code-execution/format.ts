import type { ExecutionResult } from "./types";

export function formatExecutionOutput(result: ExecutionResult): string {
  if (result.status === "compile_error") {
    return ["Compilation failed:", result.compileOutput || result.message].filter(Boolean).join("\n");
  }

  const parts = [result.stdout, result.stderr].filter((part) => part && part.trim().length > 0);
  if (result.status === "timeout") parts.push("Time limit exceeded");
  else if (result.status === "runtime_error" && result.message) parts.push(result.message);

  const output = parts.join("\n");
  return output.trim().length > 0 ? output : "No output (print to stdout)";
}
