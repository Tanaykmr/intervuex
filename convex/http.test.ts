// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { Webhook } from "svix";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import schema from "./schema";
import { modules } from "./test.setup";

function setup() {
  return convexTest(schema, modules);
}

const SECRET = "whsec_" + btoa("intervuex-test-webhook-secret");

function userCreated(overrides: Record<string, unknown> = {}) {
  return {
    type: "user.created",
    object: "event",
    data: {
      id: "user_hook",
      first_name: "Ada",
      last_name: "Lovelace",
      image_url: "https://example.com/ada.png",
      primary_email_address_id: "idn_primary",
      email_addresses: [
        { id: "idn_other", email_address: "other@example.com" },
        { id: "idn_primary", email_address: "ada@example.com" },
      ],
      ...overrides,
    },
  };
}

function signedRequest(body: string, secret = SECRET) {
  const id = "msg_1";
  const timestamp = new Date();
  const signature = new Webhook(secret).sign(id, timestamp, body);
  return {
    method: "POST",
    headers: {
      "svix-id": id,
      "svix-timestamp": Math.floor(timestamp.getTime() / 1000).toString(),
      "svix-signature": signature,
    },
    body,
  };
}

describe("clerk webhook", () => {
  beforeEach(() => {
    vi.stubEnv("CLERK_WEBHOOK_SECRET", SECRET);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const findUser = (t: ReturnType<typeof setup>) =>
    t.run((ctx) =>
      ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", "user_hook"))
        .first()
    );

  it("verifies the signature against the raw body, not re-serialized JSON", async () => {
    const t = setup();
    const body = JSON.stringify(userCreated(), null, 2);
    const response = await t.fetch("/clerk-webhook", signedRequest(body));
    expect(response.status).toBe(200);
    expect(await findUser(t)).toMatchObject({
      name: "Ada Lovelace",
      email: "ada@example.com",
      role: "candidate",
      roleChosen: false,
    });
  });

  it("rejects a bad signature", async () => {
    const t = setup();
    const body = JSON.stringify(userCreated());
    const request = signedRequest(body, "whsec_" + btoa("some-other-secret"));
    const response = await t.fetch("/clerk-webhook", request);
    expect(response.status).toBe(400);
    expect(await findUser(t)).toBeNull();
  });

  it("rejects a tampered body", async () => {
    const t = setup();
    const request = signedRequest(JSON.stringify(userCreated()));
    const response = await t.fetch("/clerk-webhook", { ...request, body: JSON.stringify(userCreated({ id: "user_evil" })) });
    expect(response.status).toBe(400);
  });

  it("creates a user without an email address", async () => {
    const t = setup();
    const body = JSON.stringify(userCreated({ email_addresses: [], primary_email_address_id: null }));
    const response = await t.fetch("/clerk-webhook", signedRequest(body));
    expect(response.status).toBe(200);
    expect(await findUser(t)).toMatchObject({ email: "" });
  });
});
