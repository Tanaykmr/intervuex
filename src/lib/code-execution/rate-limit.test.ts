import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rate-limit";

describe("createRateLimiter", () => {
  it("allows up to the limit per key within the window", () => {
    let now = 0;
    const limiter = createRateLimiter({ limit: 2, windowMs: 1000, now: () => now });
    expect(limiter.check("a").allowed).toBe(true);
    expect(limiter.check("a").allowed).toBe(true);
    now = 400;
    expect(limiter.check("a")).toEqual({ allowed: false, retryAfterMs: 600 });
    expect(limiter.check("b").allowed).toBe(true);
    now = 1000;
    expect(limiter.check("a").allowed).toBe(true);
  });
});
