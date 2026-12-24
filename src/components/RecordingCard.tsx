import { CallRecording } from "@stream-io/video-react-sdk";
import toast from "react-hot-toast";
import { format } from "date-fns";
import { calculateRecordingDuration } from "@/lib/utils";
import { Card, CardContent, CardFooter, CardHeader } from "./ui/card";
import { CalendarIcon, ClockIcon, CopyIcon, PlayIcon } from "lucide-react";
import { Button } from "./ui/button";

function RecordingCard({ recording }: { recording: CallRecording }) {
  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(recording.url);
      toast.success("Recording link copied to clipboard");
    } catch {
      toast.error("Failed to copy link to clipboard");
    }
  };

  const formattedStartTime = recording.start_time
    ? format(new Date(recording.start_time), "MMM d, yyyy, hh:mm a")
    : "Unknown date";

  const duration =
    recording.start_time && recording.end_time
      ? calculateRecordingDuration(recording.start_time, recording.end_time)
      : "Unknown duration";

  return (
    <Card className="transition-shadow hover:shadow-md">
      <CardHeader className="gap-1.5 space-y-0 text-sm tabular-nums text-muted-foreground">
        <div className="flex items-center gap-2">
          <CalendarIcon className="size-4" aria-hidden="true" />
          <span>{formattedStartTime}</span>
        </div>
        <div className="flex items-center gap-2">
          <ClockIcon className="size-4" aria-hidden="true" />
          <span>
            <span className="sr-only">Duration: </span>
            {duration}
          </span>
        </div>
      </CardHeader>

      <CardContent>
        <a
          href={recording.url}
          target="_blank"
          rel="noopener noreferrer"
          tabIndex={-1}
          aria-hidden="true"
          className="group flex aspect-video w-full items-center justify-center rounded-lg bg-muted/50"
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-background/90 transition-colors group-hover:bg-primary">
            <PlayIcon className="size-6 text-muted-foreground transition-colors group-hover:text-primary-foreground" />
          </span>
        </a>
      </CardContent>

      <CardFooter className="gap-2">
        <Button asChild className="flex-1">
          <a href={recording.url} target="_blank" rel="noopener noreferrer">
            <PlayIcon aria-hidden="true" />
            Play Recording
          </a>
        </Button>
        <Button variant="secondary" size="icon" aria-label="Copy recording link" onClick={handleCopyLink}>
          <CopyIcon aria-hidden="true" />
        </Button>
      </CardFooter>
    </Card>
  );
}
export default RecordingCard;
