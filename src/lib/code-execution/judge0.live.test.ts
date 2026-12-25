import { describe, expect, it } from "vitest";
import { createJudge0Provider, parseJudge0LanguageIds } from "./judge0";
import type { SupportedLanguage } from "./types";

// Runs against a real Judge0 only when JUDGE0_LIVE_URL is set: `npm run judge0:smoke`.
const url = process.env.JUDGE0_LIVE_URL;

const programs: Record<SupportedLanguage, string> = {
  javascript: `function solution(input) {\n  return input;\n}\n\nconsole.log(solution("hello"));\n`,
  typescript: `export function solution(input: unknown): unknown {\n  return input;\n}\n\nconsole.log(solution("hello"));\n`,
  python: `def solution(input):\n    return input\n\nprint(solution("hello"))\n`,
  java: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println(solution("hello"));\n    }\n\n    static String solution(String input) {\n        return input;\n    }\n}\n`,
  cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nstring solution(const string &input){\n    return input;\n}\n\nint main(){\n    cout << solution("hello") << endl;\n    return 0;\n}\n`,
  go: `package main\n\nimport (\n    "fmt"\n)\n\nfunc solution(input interface{}) interface{} {\n    return input\n}\n\nfunc main(){\n    fmt.Println(solution("hello"))\n}\n`,
};

describe.skipIf(!url)("Judge0 live round trip", () => {
  const provider = createJudge0Provider({
    url: url ?? "http://localhost:2358",
    apiKey: process.env.JUDGE0_LIVE_API_KEY,
    languageIds: parseJudge0LanguageIds(process.env.JUDGE0_LIVE_LANGUAGE_IDS),
    timeoutMs: 60_000,
  });

  for (const [language, code] of Object.entries(programs) as Array<[SupportedLanguage, string]>) {
    it(`runs the ${language} editor template`, async () => {
      const result = await provider.execute({ language, code });
      expect(result, JSON.stringify(result)).toMatchObject({ status: "success", stdout: "hello\n" });
    }, 90_000);
  }

  it("reports compile errors", async () => {
    const result = await provider.execute({ language: "cpp", code: "int main() { return x; }" });
    expect(result.status).toBe("compile_error");
    expect(result.compileOutput).toContain("x");
  }, 90_000);

  it("reports runtime errors", async () => {
    const result = await provider.execute({ language: "python", code: "raise SystemExit(3)" });
    expect(result).toMatchObject({ status: "runtime_error", exitCode: 3 });
  }, 90_000);
});
