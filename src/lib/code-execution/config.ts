import { createJudge0Provider, parseJudge0LanguageIds } from "./judge0";
import { createPistonProvider } from "./piston";
import type { CodeExecutionProvider } from "./types";

type Env = Record<string, string | undefined>;

export type ProviderResolution =
  | { provider: CodeExecutionProvider; reason?: undefined }
  | { provider: null; reason: string };

function isHttpUrl(value: string | undefined): value is string {
  if (!value) return false;
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

export function resolveCodeExecutionProvider(env: Env = process.env): ProviderResolution {
  const name = env.CODE_EXEC_PROVIDER?.trim().toLowerCase();
  if (!name) return { provider: null, reason: "CODE_EXEC_PROVIDER is not set" };

  if (name === "piston") {
    const url = env.PISTON_URL?.trim();
    if (!isHttpUrl(url)) return { provider: null, reason: "PISTON_URL must be an http(s) URL" };
    return { provider: createPistonProvider({ url }) };
  }

  if (name === "judge0") {
    const url = env.JUDGE0_URL?.trim();
    if (!isHttpUrl(url)) return { provider: null, reason: "JUDGE0_URL must be an http(s) URL" };
    const apiKey = env.JUDGE0_API_KEY?.trim() || undefined;
    if (!apiKey && new URL(url).host.endsWith(".rapidapi.com")) {
      return { provider: null, reason: "JUDGE0_API_KEY is required for the RapidAPI Judge0 host" };
    }
    return {
      provider: createJudge0Provider({
        url,
        apiKey,
        languageIds: parseJudge0LanguageIds(env.JUDGE0_LANGUAGE_IDS),
      }),
    };
  }

  return { provider: null, reason: `Unknown CODE_EXEC_PROVIDER "${name}" (expected "piston" or "judge0")` };
}
