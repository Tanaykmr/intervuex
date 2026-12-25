import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { canViewInterview, getCaller, isInterviewer, isListedInterviewer, requireCaller } from "./lib/auth";
import { canTransition, interviewStatus, isAlreadyReached } from "./lib/interviewStatus";

export const getAllInterviews = query({
  handler: async (ctx) => {
    const caller = await getCaller(ctx);
    if (!caller || !isInterviewer(caller.user)) return [];

    return await ctx.db.query("interviews").collect();
  },
});

export const getMyInterviews = query({
  handler: async (ctx) => {
    const caller = await getCaller(ctx);
    if (!caller) return [];

    return await ctx.db
      .query("interviews")
      .withIndex("by_candidate_id", (q) => q.eq("candidateId", caller.clerkId))
      .collect();
  },
});

export const getInterviewByStreamCallId = query({
  args: { streamCallId: v.string() },
  handler: async (ctx, args) => {
    const caller = await getCaller(ctx);
    if (!caller) return null;

    const interview = await ctx.db
      .query("interviews")
      .withIndex("by_stream_call_id", (q) => q.eq("streamCallId", args.streamCallId))
      .first();

    if (!interview || !canViewInterview(interview, caller)) return null;
    return interview;
  },
});

export const createInterview = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    startTime: v.number(),
    endTime: v.optional(v.number()),
    status: v.optional(v.literal("upcoming")),
    streamCallId: v.string(),
    candidateId: v.string(),
    interviewerIds: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const caller = await requireCaller(ctx);
    if (!isInterviewer(caller.user)) throw new Error("Only interviewers can schedule interviews");
    if (!args.interviewerIds.includes(caller.clerkId)) {
      throw new Error("The scheduling interviewer must be one of the interviewers");
    }
    if (args.interviewerIds.includes(args.candidateId)) {
      throw new Error("The candidate cannot also be an interviewer");
    }
    if (args.endTime !== undefined && args.endTime <= args.startTime) {
      throw new Error("End time must be after start time");
    }

    return await ctx.db.insert("interviews", {
      ...args,
      status: "upcoming",
    });
  },
});

export const updateInterviewStatus = mutation({
  args: {
    id: v.id("interviews"),
    status: interviewStatus,
  },
  handler: async (ctx, args) => {
    const caller = await requireCaller(ctx);

    const interview = await ctx.db.get(args.id);
    if (!interview) throw new Error("Interview not found");
    if (!isListedInterviewer(interview, caller)) throw new Error("Forbidden");

    if (isAlreadyReached(interview.status, args.status)) return;
    if (!canTransition(interview.status, args.status)) {
      throw new Error(`Cannot change interview status from ${interview.status} to ${args.status}`);
    }

    await ctx.db.patch(args.id, {
      status: args.status,
      ...(args.status === "completed" ? { endTime: Date.now() } : {}),
    });
  },
});
