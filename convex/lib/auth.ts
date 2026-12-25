import { Doc } from "../_generated/dataModel";
import { QueryCtx } from "../_generated/server";

export async function requireIdentity(ctx: QueryCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Unauthenticated");
  return identity;
}

export async function findUserByClerkId(ctx: QueryCtx, clerkId: string) {
  return await ctx.db
    .query("users")
    .withIndex("by_clerk_id", (q) => q.eq("clerkId", clerkId))
    .first();
}

export async function getCaller(ctx: QueryCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  const user = await findUserByClerkId(ctx, identity.subject);
  return { clerkId: identity.subject, user };
}

export async function requireCaller(ctx: QueryCtx) {
  const caller = await getCaller(ctx);
  if (!caller) throw new Error("Unauthenticated");
  return caller;
}

export function isInterviewer(user: Doc<"users"> | null) {
  return user?.role === "interviewer";
}

export function isListedInterviewer(
  interview: Doc<"interviews">,
  caller: { clerkId: string; user: Doc<"users"> | null }
) {
  return isInterviewer(caller.user) && interview.interviewerIds.includes(caller.clerkId);
}

export function canReadComments(
  interview: Doc<"interviews">,
  caller: { clerkId: string; user: Doc<"users"> | null }
) {
  return interview.candidateId !== caller.clerkId && isListedInterviewer(interview, caller);
}

export function canViewInterview(
  interview: Doc<"interviews">,
  caller: { clerkId: string; user: Doc<"users"> | null }
) {
  return (
    interview.candidateId === caller.clerkId ||
    interview.interviewerIds.includes(caller.clerkId) ||
    isInterviewer(caller.user)
  );
}
