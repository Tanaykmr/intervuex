// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it } from "vitest";
import { api, internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";
import schema from "./schema";
import { modules } from "./test.setup";

const LISTED = "user_listed_interviewer";
const OTHER_INTERVIEWER = "user_other_interviewer";
const CANDIDATE = "user_candidate";
const OTHER_CANDIDATE = "user_other_candidate";

function setup() {
  return convexTest(schema, modules);
}

type T = ReturnType<typeof setup>;

async function seed(t: T) {
  return await t.run(async (ctx) => {
    const user = (clerkId: string, role: "candidate" | "interviewer") =>
      ctx.db.insert("users", { clerkId, role, name: clerkId, email: `${clerkId}@example.com` });
    await user(LISTED, "interviewer");
    await user(OTHER_INTERVIEWER, "interviewer");
    await user(CANDIDATE, "candidate");
    await user(OTHER_CANDIDATE, "candidate");
    return await ctx.db.insert("interviews", {
      title: "Systems design",
      startTime: 1_000,
      endTime: 2_000,
      status: "upcoming",
      streamCallId: "call_1",
      candidateId: CANDIDATE,
      interviewerIds: [LISTED],
    });
  });
}

async function setStatus(t: T, id: Id<"interviews">, status: "upcoming" | "completed" | "succeeded" | "failed") {
  await t.run((ctx) => ctx.db.patch(id, { status }));
}

const as = (t: T, subject: string) => t.withIdentity({ subject });

describe("unauthenticated callers", () => {
  let t: T;
  let interviewId: Id<"interviews">;
  beforeEach(async () => {
    t = setup();
    interviewId = await seed(t);
  });

  it("get no data from queries", async () => {
    expect(await t.query(api.users.getUsers, {})).toEqual([]);
    expect(await t.query(api.users.getUserByClerkId, { clerkId: CANDIDATE })).toBeNull();
    expect(await t.query(api.interviews.getAllInterviews, {})).toEqual([]);
    expect(await t.query(api.interviews.getMyInterviews, {})).toEqual([]);
    expect(await t.query(api.interviews.getInterviewByStreamCallId, { streamCallId: "call_1" })).toBeNull();
    expect(await t.query(api.comments.getComments, { interviewId })).toEqual([]);
    expect(await t.query(api.code.getCodeStateByCallId, { streamCallId: "call_1" })).toBeNull();
  });

  it("cannot call mutations", async () => {
    await expect(
      t.mutation(api.users.syncUser, { clerkId: "user_x", name: "X", email: "x@example.com" })
    ).rejects.toThrow("Unauthenticated");
    await expect(
      t.mutation(api.users.updateUserRole, { clerkId: CANDIDATE, role: "interviewer" })
    ).rejects.toThrow("Unauthenticated");
    await expect(
      t.mutation(api.interviews.updateInterviewStatus, { id: interviewId, status: "completed" })
    ).rejects.toThrow("Unauthenticated");
    await expect(
      t.mutation(api.comments.addComment, { interviewId, content: "hi", rating: 3 })
    ).rejects.toThrow("Unauthenticated");
    await expect(
      t.mutation(api.interviews.createInterview, {
        title: "x",
        startTime: 1,
        streamCallId: "call_2",
        candidateId: CANDIDATE,
        interviewerIds: [LISTED],
      })
    ).rejects.toThrow("Unauthenticated");
    await expect(
      t.mutation(api.code.upsertCodeState, { streamCallId: "call_1", language: "python", questionId: "q", code: "" })
    ).rejects.toThrow("Unauthorized");
  });
});

describe("users", () => {
  let t: T;
  beforeEach(async () => {
    t = setup();
    await seed(t);
  });

  it("syncUser only creates the caller's own row", async () => {
    await expect(
      as(t, "user_new").mutation(api.users.syncUser, { clerkId: "user_someone_else", name: "S", email: "s@example.com" })
    ).rejects.toThrow("Forbidden");

    await as(t, "user_new").mutation(api.users.syncUser, { clerkId: "user_new", name: "N", email: "n@example.com" });
    const row = await as(t, "user_new").query(api.users.getUserByClerkId, { clerkId: "user_new" });
    expect(row).toMatchObject({ clerkId: "user_new", role: "candidate", roleChosen: false });
  });

  it("syncUser does not touch an existing row", async () => {
    await as(t, LISTED).mutation(api.users.syncUser, { clerkId: LISTED, name: "Renamed", email: "r@example.com" });
    const row = await as(t, LISTED).query(api.users.getUserByClerkId, { clerkId: LISTED });
    expect(row).toMatchObject({ role: "interviewer", name: LISTED });
  });

  it("the role chooser flag is cleared once the user picks a role", async () => {
    await as(t, "user_new").mutation(api.users.syncUser, { clerkId: "user_new", name: "N", email: "n@example.com" });
    await as(t, "user_new").mutation(api.users.updateUserRole, { clerkId: "user_new", role: "interviewer" });
    const row = await as(t, "user_new").query(api.users.getUserByClerkId, { clerkId: "user_new" });
    expect(row).toMatchObject({ role: "interviewer", roleChosen: true });
  });

  it("users created before the flag existed are not prompted", async () => {
    const row = await as(t, CANDIDATE).query(api.users.getUserByClerkId, { clerkId: CANDIDATE });
    expect(row?.roleChosen).toBeUndefined();
  });

  it("nobody can change another user's role", async () => {
    await expect(
      as(t, LISTED).mutation(api.users.updateUserRole, { clerkId: CANDIDATE, role: "interviewer" })
    ).rejects.toThrow("Forbidden");
  });

  it("interviewers list every user, candidates only see themselves", async () => {
    expect(await as(t, LISTED).query(api.users.getUsers, {})).toHaveLength(4);
    const own = await as(t, CANDIDATE).query(api.users.getUsers, {});
    expect(own.map((u) => u.clerkId)).toEqual([CANDIDATE]);
    expect(await as(t, "user_without_row").query(api.users.getUsers, {})).toEqual([]);
  });

  it("getUserByClerkId returns other users only to interviewers", async () => {
    expect(await as(t, CANDIDATE).query(api.users.getUserByClerkId, { clerkId: OTHER_CANDIDATE })).toBeNull();
    expect(await as(t, CANDIDATE).query(api.users.getUserByClerkId, { clerkId: CANDIDATE })).not.toBeNull();
    expect(await as(t, LISTED).query(api.users.getUserByClerkId, { clerkId: CANDIDATE })).not.toBeNull();
  });

  it("the webhook path creates users without a caller identity", async () => {
    await t.mutation(internal.users.syncUserFromClerkWebhook, { clerkId: "user_hook", name: "H", email: "" });
    const row = await as(t, "user_hook").query(api.users.getUserByClerkId, { clerkId: "user_hook" });
    expect(row).toMatchObject({ role: "candidate", roleChosen: false });
  });
});

describe("reading interviews", () => {
  let t: T;
  beforeEach(async () => {
    t = setup();
    await seed(t);
  });

  it.each([
    [LISTED, true],
    [OTHER_INTERVIEWER, true],
    [CANDIDATE, true],
    [OTHER_CANDIDATE, false],
  ])("getInterviewByStreamCallId as %s -> visible: %s", async (subject, visible) => {
    const interview = await as(t, subject).query(api.interviews.getInterviewByStreamCallId, { streamCallId: "call_1" });
    expect(interview !== null).toBe(visible);
  });

  it.each([
    [LISTED, 1],
    [OTHER_INTERVIEWER, 1],
    [CANDIDATE, 0],
    [OTHER_CANDIDATE, 0],
  ])("getAllInterviews as %s returns %i", async (subject, count) => {
    expect(await as(t, subject).query(api.interviews.getAllInterviews, {})).toHaveLength(count);
  });

  it("getMyInterviews returns only the caller's interviews as candidate", async () => {
    expect(await as(t, CANDIDATE).query(api.interviews.getMyInterviews, {})).toHaveLength(1);
    expect(await as(t, OTHER_CANDIDATE).query(api.interviews.getMyInterviews, {})).toHaveLength(0);
  });
});

describe("creating interviews", () => {
  let t: T;
  beforeEach(async () => {
    t = setup();
    await seed(t);
  });

  const args = {
    title: "Pairing",
    startTime: 10_000,
    endTime: 20_000,
    status: "upcoming" as const,
    streamCallId: "call_2",
    candidateId: CANDIDATE,
    interviewerIds: [LISTED],
  };

  it("lets an interviewer schedule an interview they take part in", async () => {
    const id = await as(t, LISTED).mutation(api.interviews.createInterview, args);
    const row = await t.run((ctx) => ctx.db.get(id));
    expect(row?.status).toBe("upcoming");
  });

  it("rejects candidates", async () => {
    await expect(
      as(t, CANDIDATE).mutation(api.interviews.createInterview, { ...args, interviewerIds: [CANDIDATE] })
    ).rejects.toThrow("Only interviewers");
  });

  it("rejects an interviewer who is not one of the interviewers", async () => {
    await expect(as(t, OTHER_INTERVIEWER).mutation(api.interviews.createInterview, args)).rejects.toThrow(
      "must be one of the interviewers"
    );
  });

  it("rejects a candidate who is also in the interviewer list", async () => {
    await expect(
      as(t, LISTED).mutation(api.interviews.createInterview, { ...args, interviewerIds: [LISTED, CANDIDATE] })
    ).rejects.toThrow("candidate cannot also be an interviewer");
    await expect(
      as(t, LISTED).mutation(api.interviews.createInterview, { ...args, candidateId: LISTED })
    ).rejects.toThrow("candidate cannot also be an interviewer");
  });

  it("rejects an end time before the start time", async () => {
    await expect(
      as(t, LISTED).mutation(api.interviews.createInterview, { ...args, endTime: args.startTime })
    ).rejects.toThrow("End time");
  });
});

describe("changing interview status", () => {
  let t: T;
  let interviewId: Id<"interviews">;
  beforeEach(async () => {
    t = setup();
    interviewId = await seed(t);
  });

  const statusOf = async () => (await t.run((ctx) => ctx.db.get(interviewId)))?.status;

  it.each([OTHER_INTERVIEWER, CANDIDATE, OTHER_CANDIDATE])("is forbidden for %s", async (subject) => {
    await expect(
      as(t, subject).mutation(api.interviews.updateInterviewStatus, { id: interviewId, status: "completed" })
    ).rejects.toThrow("Forbidden");
    expect(await statusOf()).toBe("upcoming");
  });

  it("is forbidden for a listed interviewer who has since switched to candidate", async () => {
    await t.run(async (ctx) => {
      const row = await ctx.db
        .query("users")
        .withIndex("by_clerk_id", (q) => q.eq("clerkId", LISTED))
        .first();
      await ctx.db.patch(row!._id, { role: "candidate" });
    });
    await expect(
      as(t, LISTED).mutation(api.interviews.updateInterviewStatus, { id: interviewId, status: "completed" })
    ).rejects.toThrow("Forbidden");
  });

  it("is forbidden for the candidate after switching to interviewer, even when listed", async () => {
    await as(t, CANDIDATE).mutation(api.users.updateUserRole, { clerkId: CANDIDATE, role: "interviewer" });
    await expect(
      as(t, CANDIDATE).mutation(api.interviews.updateInterviewStatus, { id: interviewId, status: "completed" })
    ).rejects.toThrow("Forbidden");
    await t.run((ctx) => ctx.db.patch(interviewId, { interviewerIds: [LISTED, CANDIDATE] }));
    await expect(
      as(t, CANDIDATE).mutation(api.interviews.updateInterviewStatus, { id: interviewId, status: "completed" })
    ).rejects.toThrow("Forbidden");
    expect(await statusOf()).toBe("upcoming");
  });

  it("follows upcoming -> completed -> succeeded and records the end time", async () => {
    await as(t, LISTED).mutation(api.interviews.updateInterviewStatus, { id: interviewId, status: "completed" });
    const completed = await t.run((ctx) => ctx.db.get(interviewId));
    expect(completed?.status).toBe("completed");
    expect(completed?.endTime).not.toBe(2_000);

    await as(t, LISTED).mutation(api.interviews.updateInterviewStatus, { id: interviewId, status: "succeeded" });
    expect(await statusOf()).toBe("succeeded");
  });

  it.each([
    ["upcoming", "succeeded"],
    ["upcoming", "failed"],
    ["completed", "upcoming"],
    ["succeeded", "failed"],
    ["succeeded", "upcoming"],
    ["failed", "succeeded"],
    ["failed", "upcoming"],
  ] as const)("rejects %s -> %s", async (from, to) => {
    await setStatus(t, interviewId, from);
    await expect(
      as(t, LISTED).mutation(api.interviews.updateInterviewStatus, { id: interviewId, status: to })
    ).rejects.toThrow(`Cannot change interview status from ${from} to ${to}`);
    expect(await statusOf()).toBe(from);
  });

  it.each([
    ["completed", "completed"],
    ["succeeded", "succeeded"],
    ["succeeded", "completed"],
    ["failed", "completed"],
  ] as const)("treats %s -> %s as a no-op", async (from, to) => {
    await setStatus(t, interviewId, from);
    const before = await t.run((ctx) => ctx.db.get(interviewId));
    await as(t, LISTED).mutation(api.interviews.updateInterviewStatus, { id: interviewId, status: to });
    const after = await t.run((ctx) => ctx.db.get(interviewId));
    expect(after).toEqual(before);
  });

  it("rejects a status outside the allowed set", async () => {
    await expect(
      as(t, LISTED).mutation(api.interviews.updateInterviewStatus, {
        id: interviewId,
        status: "hired" as "completed",
      })
    ).rejects.toThrow();
  });
});

describe("comments", () => {
  let t: T;
  let interviewId: Id<"interviews">;
  beforeEach(async () => {
    t = setup();
    interviewId = await seed(t);
  });

  it("only a listed interviewer can comment", async () => {
    for (const subject of [OTHER_INTERVIEWER, CANDIDATE, OTHER_CANDIDATE]) {
      await expect(
        as(t, subject).mutation(api.comments.addComment, { interviewId, content: "x", rating: 3 })
      ).rejects.toThrow("Forbidden");
    }
    await as(t, LISTED).mutation(api.comments.addComment, { interviewId, content: "Strong", rating: 5 });
    const comments = await as(t, LISTED).query(api.comments.getComments, { interviewId });
    expect(comments).toMatchObject([{ content: "Strong", rating: 5, interviewerId: LISTED }]);
  });

  it("the candidate cannot comment after switching to interviewer, even when listed", async () => {
    await as(t, CANDIDATE).mutation(api.users.updateUserRole, { clerkId: CANDIDATE, role: "interviewer" });
    await expect(
      as(t, CANDIDATE).mutation(api.comments.addComment, { interviewId, content: "x", rating: 5 })
    ).rejects.toThrow("Forbidden");
    await t.run((ctx) => ctx.db.patch(interviewId, { interviewerIds: [LISTED, CANDIDATE] }));
    await expect(
      as(t, CANDIDATE).mutation(api.comments.addComment, { interviewId, content: "x", rating: 5 })
    ).rejects.toThrow("Forbidden");
    expect(await t.run((ctx) => ctx.db.query("comments").collect())).toEqual([]);
  });

  it.each([0, 6, 2.5])("rejects rating %s", async (rating) => {
    await expect(
      as(t, LISTED).mutation(api.comments.addComment, { interviewId, content: "x", rating })
    ).rejects.toThrow("Rating");
  });

  it("only a listed interviewer can read comments", async () => {
    await as(t, LISTED).mutation(api.comments.addComment, { interviewId, content: "Strong", rating: 5 });
    expect(await as(t, LISTED).query(api.comments.getComments, { interviewId })).toMatchObject([
      { content: "Strong", rating: 5, interviewerId: LISTED },
    ]);
    for (const subject of [OTHER_INTERVIEWER, CANDIDATE, OTHER_CANDIDATE]) {
      expect(await as(t, subject).query(api.comments.getComments, { interviewId })).toEqual([]);
    }
    expect(await t.query(api.comments.getComments, { interviewId })).toEqual([]);
  });

  it("the candidate cannot read comments after switching to interviewer", async () => {
    await as(t, LISTED).mutation(api.comments.addComment, { interviewId, content: "Strong", rating: 5 });
    await as(t, CANDIDATE).mutation(api.users.updateUserRole, { clerkId: CANDIDATE, role: "interviewer" });
    expect(await as(t, CANDIDATE).query(api.comments.getComments, { interviewId })).toEqual([]);
  });

  it("the candidate cannot read comments even when listed as an interviewer", async () => {
    await as(t, LISTED).mutation(api.comments.addComment, { interviewId, content: "Strong", rating: 5 });
    await t.run((ctx) => ctx.db.patch(interviewId, { interviewerIds: [LISTED, CANDIDATE] }));
    await as(t, CANDIDATE).mutation(api.users.updateUserRole, { clerkId: CANDIDATE, role: "interviewer" });
    expect(await as(t, CANDIDATE).query(api.comments.getComments, { interviewId })).toEqual([]);
    expect(await as(t, LISTED).query(api.comments.getComments, { interviewId })).toHaveLength(1);
  });

  it("a listed interviewer who switched to candidate cannot read comments", async () => {
    await as(t, LISTED).mutation(api.comments.addComment, { interviewId, content: "Strong", rating: 5 });
    await as(t, LISTED).mutation(api.users.updateUserRole, { clerkId: LISTED, role: "candidate" });
    expect(await as(t, LISTED).query(api.comments.getComments, { interviewId })).toEqual([]);
  });
});
