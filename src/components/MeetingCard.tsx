import useMeetingActions from "@/hooks/useMeetingActions";
import { Doc } from "../../convex/_generated/dataModel";
import { getMeetingStatus } from "@/lib/utils";
import { MEETING_STATUS_BADGE } from "@/constants";
import { format } from "date-fns";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "./ui/card";
import { CalendarIcon } from "lucide-react";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";

type Interview = Doc<"interviews">;

function MeetingCard({ interview }: { interview: Interview }) {
  const { joinMeeting } = useMeetingActions();

  const status = getMeetingStatus(interview);
  const badge = MEETING_STATUS_BADGE[status];
  const formattedDate = format(new Date(interview.startTime), "EEEE, MMMM d · h:mm a");

  return (
    <Card className="flex flex-col">
      <CardHeader className="gap-2 space-y-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm tabular-nums text-muted-foreground">
            <CalendarIcon className="size-4 shrink-0" aria-hidden="true" />
            <time dateTime={new Date(interview.startTime).toISOString()}>{formattedDate}</time>
          </div>

          <Badge variant={badge.variant} className="shrink-0">
            {badge.label}
          </Badge>
        </div>

        <CardTitle className="text-balance">{interview.title}</CardTitle>

        {interview.description && (
          <CardDescription className="line-clamp-2 text-pretty">{interview.description}</CardDescription>
        )}
      </CardHeader>

      {status !== "completed" && (
        <CardContent className="mt-auto">
          {status === "live" ? (
            <Button className="w-full" onClick={() => joinMeeting(interview.streamCallId)}>
              Join Meeting
            </Button>
          ) : (
            <Button variant="outline" className="w-full" disabled>
              Waiting to Start
            </Button>
          )}
        </CardContent>
      )}
    </Card>
  );
}
export default MeetingCard;
