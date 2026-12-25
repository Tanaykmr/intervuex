import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { canReadComments, getCaller, isListedInterviewer, requireCaller } from "./lib/auth";

// add a new comment
export const addComment = mutation({
  args: {
    interviewId: v.id("interviews"),
    content: v.string(),
    rating: v.number(),
  },
  handler: async (ctx, args) => {
    const caller = await requireCaller(ctx);

    const interview = await ctx.db.get(args.interviewId);
    if (!interview) throw new Error("Interview not found");
    if (!isListedInterviewer(interview, caller)) throw new Error("Forbidden");
    if (!Number.isInteger(args.rating) || args.rating < 1 || args.rating > 5) {
      throw new Error("Rating must be an integer from 1 to 5");
    }

    return await ctx.db.insert("comments", {
      interviewId: args.interviewId,
      content: args.content,
      rating: args.rating,
      interviewerId: caller.clerkId,
    });
  },
});

// get all comments for an interview
export const getComments = query({
  args: { interviewId: v.id("interviews") },
  handler: async (ctx, args) => {
    const caller = await getCaller(ctx);
    if (!caller) return [];

    const interview = await ctx.db.get(args.interviewId);
    if (!interview || !canReadComments(interview, caller)) return [];

    return await ctx.db
      .query("comments")
      .withIndex("by_interview_id", (q) => q.eq("interviewId", args.interviewId))
      .collect();
  },
});
