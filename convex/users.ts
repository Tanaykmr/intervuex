import { v } from "convex/values";
import { internalMutation, mutation, MutationCtx, query } from "./_generated/server";
import { findUserByClerkId, getCaller, isInterviewer, requireIdentity } from "./lib/auth";

const userProfileArgs = {
  name: v.string(),
  email: v.string(),
  clerkId: v.string(),
  image: v.optional(v.string()),
};

async function insertUserIfMissing(
  ctx: MutationCtx,
  args: { name: string; email: string; clerkId: string; image?: string }
) {
  const existingUser = await findUserByClerkId(ctx, args.clerkId);
  if (existingUser) return existingUser._id;

  return await ctx.db.insert("users", {
    ...args,
    role: "candidate",
    roleChosen: false,
  });
}

export const syncUser = mutation({
  args: userProfileArgs,
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);
    if (identity.subject !== args.clerkId) throw new Error("Forbidden");

    return await insertUserIfMissing(ctx, args);
  },
});

export const syncUserFromClerkWebhook = internalMutation({
  args: userProfileArgs,
  handler: async (ctx, args) => {
    return await insertUserIfMissing(ctx, args);
  },
});

export const updateUserRole = mutation({
  args: {
    clerkId: v.string(),
    role: v.union(v.literal("candidate"), v.literal("interviewer")),
  },
  handler: async (ctx, args) => {
    const identity = await requireIdentity(ctx);

    // Only allow users to update their own role (or extend with admin check)
    if (identity.subject !== args.clerkId) {
      throw new Error("Forbidden");
    }

    const user = await findUserByClerkId(ctx, args.clerkId);
    if (!user) throw new Error("User not found");

    await ctx.db.patch(user._id, { role: args.role, roleChosen: true });
    return { ok: true };
  },
});

export const getUsers = query({
  handler: async (ctx) => {
    const caller = await getCaller(ctx);
    if (!caller) return [];

    if (isInterviewer(caller.user)) {
      return await ctx.db.query("users").collect();
    }

    return caller.user ? [caller.user] : [];
  },
});

export const getUserByClerkId = query({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const caller = await getCaller(ctx);
    if (!caller) return null;

    if (args.clerkId === caller.clerkId) return caller.user;
    if (!isInterviewer(caller.user)) return null;

    return await findUserByClerkId(ctx, args.clerkId);
  },
});
