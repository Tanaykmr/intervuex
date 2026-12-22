import { Infer, v } from "convex/values";

export const interviewStatus = v.union(
  v.literal("upcoming"),
  v.literal("completed"),
  v.literal("succeeded"),
  v.literal("failed")
);

export type InterviewStatus = Infer<typeof interviewStatus>;

const NEXT_STATUSES: Record<InterviewStatus, readonly InterviewStatus[]> = {
  upcoming: ["completed"],
  completed: ["succeeded", "failed"],
  succeeded: [],
  failed: [],
};

export function canTransition(from: InterviewStatus, to: InterviewStatus) {
  return NEXT_STATUSES[from].includes(to);
}

export function isAlreadyReached(from: InterviewStatus, to: InterviewStatus) {
  if (from === to) return true;
  return to === "completed" && (from === "succeeded" || from === "failed");
}
