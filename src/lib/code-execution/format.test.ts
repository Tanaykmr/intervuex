import { describe, expect, it } from "vitest";
import { formatExecutionOutput } from "./format";

const base = { stdout: "", stderr: "", compileOutput: "", exitCode: 0 };

describe("formatExecutionOutput", () => {
  it("shows stdout and stderr", () => {
    expect(formatExecutionOutput({ ...base, status: "success", stdout: "out", stderr: "warn" })).toBe("out\nwarn");
  });
  it("shows compile output", () => {
    expect(formatExecutionOutput({ ...base, status: "compile_error", compileOutput: "bad" })).toBe("Compilation failed:\nbad");
  });
  it("flags timeouts and runtime errors", () => {
    expect(formatExecutionOutput({ ...base, status: "timeout", stdout: "partial" })).toBe("partial\nTime limit exceeded");
    expect(formatExecutionOutput({ ...base, status: "runtime_error", stderr: "boom", message: "Runtime Error (NZEC)" })).toBe(
      "boom\nRuntime Error (NZEC)"
    );
  });
  it("explains empty output", () => {
    expect(formatExecutionOutput({ ...base, status: "success" })).toBe("No output (print to stdout)");
  });
});
