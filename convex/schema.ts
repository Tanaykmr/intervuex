import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { interviewStatus } from "./lib/interviewStatus";

export default defineSchema({
  users: defineTable({
    name: v.string(),
    email: v.string(),
    image: v.optional(v.string()),
    role: v.union(v.literal("candidate"), v.literal("interviewer")),
    roleChosen: v.optional(v.boolean()),
    clerkId: v.string(),
  }).index("by_clerk_id", ["clerkId"]),

  interviews: defineTable({
    title: v.string(),
    description: v.optional(v.string()),
    startTime: v.number(),
    endTime: v.optional(v.number()),
    status: interviewStatus,
    streamCallId: v.string(),
    candidateId: v.string(),
    interviewerIds: v.array(v.string()),
  })
    .index("by_candidate_id", ["candidateId"])
    .index("by_stream_call_id", ["streamCallId"]),

  comments: defineTable({
    content: v.string(),
    rating: v.number(),
    interviewerId: v.string(),
    interviewId: v.id("interviews"),
  }).index("by_interview_id", ["interviewId"]),

  codeStates: defineTable({
    streamCallId: v.string(),
    language: v.string(),
    questionId: v.string(),
    code: v.string(),
    updatedBy: v.string(),
    updatedAt: v.number(),
  }).index("by_stream_call_id", ["streamCallId"]),
});
