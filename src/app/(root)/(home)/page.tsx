"use client";

import ActionCard from "@/components/ActionCard";
import { QUICK_ACTIONS } from "@/constants";
import { useUserRole } from "@/hooks/useUserRole";
import { useQuery } from "convex/react";
import { useEffect, useState } from "react";
import { api } from "../../../../convex/_generated/api";
import MeetingModal from "@/components/MeetingModal";
import { Button } from "@/components/ui/button";
import ScheduleInterviewDialog from "@/components/ScheduleInterviewDialog";
import InterviewerInterviews from "@/components/InterviewerInterviews";
import LoaderUI from "@/components/LoaderUI";
import { Loader2Icon } from "lucide-react";
import MeetingCard from "@/components/MeetingCard";
import { useUser } from "@clerk/nextjs";
import { cn } from "@/lib/utils";

export default function Home() {
  const { user } = useUser();

  const { isInterviewer, isLoading } = useUserRole();
  const interviews = useQuery(api.interviews.getMyInterviews);
  const [modalType, setModalType] = useState<"start" | "join" | null>(null);
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [fadeWelcome, setFadeWelcome] = useState(false);

  useEffect(() => {
    if (!user?.id) return;
    const key = `welcomeShown:${user.id}`;
    if (sessionStorage.getItem(key)) return;

    setShowWelcome(true);
    try {
      sessionStorage.setItem(key, "1");
    } catch {}

    const t1 = setTimeout(() => setFadeWelcome(true), 4500);
    const t2 = setTimeout(() => setShowWelcome(false), 5000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [user?.id]);

  if (isLoading) return <LoaderUI />;

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-10 py-8">
      {showWelcome && (
        <div
          role="status"
          className={cn(
            "rounded-xl border bg-card p-6 text-center shadow-sm transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none",
            fadeWelcome ? "-translate-y-2 opacity-0" : "translate-y-0 opacity-100"
          )}
        >
          <p className="text-balance bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-4xl font-bold text-transparent">
            {`Welcome back${user?.firstName ? ", " + user.firstName : ""}!`}
          </p>
          <p className="mt-2 text-pretty text-muted-foreground">
            {isInterviewer
              ? "Manage your interviews and review candidates"
              : "See your upcoming interviews and join when they start"}
          </p>
        </div>
      )}

      <section aria-label="Quick actions">
        <div className="grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
          {QUICK_ACTIONS.map((action) => {
            switch (action.title) {
              case "New Call":
                return <ActionCard key={action.title} action={action} onClick={() => setModalType("start")} />;
              case "Join Interview":
                return <ActionCard key={action.title} action={action} onClick={() => setModalType("join")} />;
              case "Recordings":
                return <ActionCard key={action.title} action={action} href="/recordings" />;
              default:
                return null;
            }
          })}
        </div>

        <MeetingModal
          isOpen={modalType !== null}
          onClose={() => setModalType(null)}
          title={modalType === "join" ? "Join Meeting" : "Start Meeting"}
          isJoinMeeting={modalType === "join"}
        />
      </section>

      {isInterviewer ? (
        <section className="flex flex-col gap-6" aria-labelledby="interviews-heading">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 id="interviews-heading" className="text-3xl font-bold">
              Interviews
            </h1>
            <Button onClick={() => setShowScheduleDialog(true)}>Schedule Interview</Button>
          </div>
          <ScheduleInterviewDialog open={showScheduleDialog} onOpenChange={setShowScheduleDialog} />
          <InterviewerInterviews />
        </section>
      ) : (
        <section className="flex flex-col gap-6" aria-labelledby="interviews-heading">
          <div>
            <h1 id="interviews-heading" className="text-3xl font-bold">
              Your Interviews
            </h1>
            <p className="mt-1 text-muted-foreground">View and join your scheduled interviews</p>
          </div>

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
            <p className="py-12 text-center text-muted-foreground">
              You have no scheduled interviews at the moment. When an interviewer schedules one, it
              will appear here.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
