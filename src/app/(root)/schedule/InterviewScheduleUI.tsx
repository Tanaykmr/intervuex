"use client";

import { useQuery } from "convex/react";
import { useState } from "react";
import { api } from "../../../../convex/_generated/api";
import { Button } from "@/components/ui/button";
import { Loader2Icon } from "lucide-react";
import MeetingCard from "@/components/MeetingCard";
import ScheduleInterviewDialog from "@/components/ScheduleInterviewDialog";

function InterviewScheduleUI() {
  const [open, setOpen] = useState(false);
  const interviews = useQuery(api.interviews.getAllInterviews);

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Interviews</h1>
          <p className="mt-1 text-muted-foreground">Schedule and manage interviews</p>
        </div>
        <Button size="lg" onClick={() => setOpen(true)}>
          Schedule Interview
        </Button>
      </div>

      <ScheduleInterviewDialog open={open} onOpenChange={setOpen} />

      {interviews === undefined ? (
        <div role="status" className="flex justify-center py-12">
          <Loader2Icon className="size-8 animate-spin text-muted-foreground" aria-hidden="true" />
          <span className="sr-only">Loading interviews</span>
        </div>
      ) : interviews.length > 0 ? (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {interviews.map((interview) => (
            <MeetingCard key={interview._id} interview={interview} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 py-12 text-center">
          <p className="text-muted-foreground">No interviews scheduled yet</p>
          <Button variant="outline" onClick={() => setOpen(true)}>
            Schedule Interview
          </Button>
        </div>
      )}
    </div>
  );
}
export default InterviewScheduleUI;
