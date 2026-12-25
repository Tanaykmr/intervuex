"use client";

import { useUser } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Doc, Id } from "../../convex/_generated/dataModel";
import { getCandidateInfo, groupInterviews } from "@/lib/utils";
import { INTERVIEW_CATEGORY } from "@/constants";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CalendarIcon, CheckCircle2Icon, ClockIcon, Loader2Icon, XCircleIcon } from "lucide-react";
import { format } from "date-fns";
import CommentDialog from "@/components/CommentDialog";
import Link from "next/link";
import toast from "react-hot-toast";

type Interview = Doc<"interviews">;

export default function InterviewerInterviews() {
  const { user } = useUser();
  const users = useQuery(api.users.getUsers);
  const interviews = useQuery(api.interviews.getAllInterviews);
  const updateStatus = useMutation(api.interviews.updateInterviewStatus);

  const handleStatusUpdate = async (interviewId: Id<"interviews">, status: Interview["status"]) => {
    try {
      await updateStatus({ id: interviewId, status });
      toast.success(`Interview marked as ${status}`);
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleCopyLink = async (streamCallId: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/meeting/${streamCallId}`);
      toast.success("Meeting link copied");
    } catch {
      toast.error("Failed to copy meeting link");
    }
  };

  if (!interviews || !users) {
    return (
      <div role="status" className="flex justify-center py-12">
        <Loader2Icon className="size-8 animate-spin text-muted-foreground" aria-hidden="true" />
        <span className="sr-only">Loading interviews</span>
      </div>
    );
  }

  if (interviews.length === 0) {
    return (
      <p className="py-12 text-center text-muted-foreground">
        No interviews yet. Scheduled interviews will show up here.
      </p>
    );
  }

  const groupedInterviews = groupInterviews(interviews);

  return (
    <div className="flex flex-col gap-10">
      {INTERVIEW_CATEGORY.map((category) => {
        const list: Interview[] = groupedInterviews[category.id] ?? [];
        if (list.length === 0) return null;

        return (
          <section key={category.id} aria-labelledby={`interviews-${category.id}`}>
            <div className="mb-4 flex items-center gap-2">
              <h2 id={`interviews-${category.id}`} className="text-xl font-semibold">
                {category.title}
              </h2>
              <Badge variant={category.variant} className="tabular-nums">
                {list.length}
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {list.map((interview) => {
                const candidateInfo = getCandidateInfo(users, interview.candidateId);
                const startTime = new Date(interview.startTime);

                return (
                  <Card className="flex flex-col transition-shadow hover:shadow-md" key={interview._id}>
                    <CardHeader className="p-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="size-10">
                          <AvatarImage src={candidateInfo.image} alt="" />
                          <AvatarFallback>{candidateInfo.initials}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <CardTitle className="truncate text-base leading-normal">
                            {candidateInfo.name}
                          </CardTitle>
                          <p className="truncate text-sm text-muted-foreground">{interview.title}</p>
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent className="p-4 pt-0">
                      <div className="flex items-center gap-4 text-sm tabular-nums text-muted-foreground">
                        <div className="flex items-center gap-1.5">
                          <CalendarIcon className="size-4" aria-hidden="true" />
                          {format(startTime, "MMM dd")}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <ClockIcon className="size-4" aria-hidden="true" />
                          {format(startTime, "hh:mm a")}
                        </div>
                      </div>
                    </CardContent>

                    <CardFooter className="mt-auto flex flex-col gap-2 p-4 pt-0">
                      {interview.status === "upcoming" && (
                        <>
                          <Button asChild className="w-full">
                            <Link href={`/meeting/${interview.streamCallId}`}>Start Meeting</Link>
                          </Button>
                          <div className="grid w-full grid-cols-2 gap-2">
                            <Button variant="outline" onClick={() => handleCopyLink(interview.streamCallId)}>
                              Copy Link
                            </Button>
                            <Button
                              variant="outline"
                              onClick={() => handleStatusUpdate(interview._id, "completed")}
                            >
                              Mark Completed
                            </Button>
                          </div>
                        </>
                      )}

                      {interview.status === "completed" && (
                        <div className="grid w-full grid-cols-2 gap-2">
                          <Button onClick={() => handleStatusUpdate(interview._id, "succeeded")}>
                            <CheckCircle2Icon aria-hidden="true" />
                            Pass
                          </Button>
                          <Button
                            variant="destructive"
                            onClick={() => handleStatusUpdate(interview._id, "failed")}
                          >
                            <XCircleIcon aria-hidden="true" />
                            Fail
                          </Button>
                        </div>
                      )}
                      {user &&
                        interview.interviewerIds.includes(user.id) &&
                        interview.candidateId !== user.id && <CommentDialog interviewId={interview._id} />}
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
