"use client";

import LoaderUI from "@/components/LoaderUI";
import RecordingCard from "@/components/RecordingCard";
import useGetCalls from "@/hooks/useGetCalls";
import { CallRecording } from "@stream-io/video-react-sdk";
import { useEffect, useState } from "react";

function RecordingsPage() {
  const { calls, isLoading, error: callsError } = useGetCalls();
  const [recordings, setRecordings] = useState<CallRecording[]>();
  const [recordingsError, setRecordingsError] = useState(false);
  const hasError = callsError || recordingsError;

  useEffect(() => {
    const fetchRecordings = async () => {
      if (!calls) return;

      try {
        const callData = await Promise.all(calls.map((call) => call.queryRecordings()));
        setRecordings(callData.flatMap((call) => call.recordings));
        setRecordingsError(false);
      } catch (error) {
        console.error("Error fetching recordings:", error);
        setRecordingsError(true);
        setRecordings([]);
      }
    };

    fetchRecordings();
  }, [calls]);

  if (!hasError && (isLoading || recordings === undefined)) return <LoaderUI />;
  const list = recordings ?? [];

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 py-8">
      <div>
        <h1 className="text-3xl font-bold">Recordings</h1>
        {!hasError && (
          <p className="mt-1 tabular-nums text-muted-foreground">
            {list.length} {list.length === 1 ? "recording" : "recordings"} available
          </p>
        )}
      </div>

      {hasError ? (
        <p role="alert" className="py-12 text-center text-destructive">
          Failed to load recordings. Refresh the page to try again.
        </p>
      ) : list.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {list.map((r) => (
            <RecordingCard key={r.url} recording={r} />
          ))}
        </div>
      ) : (
        <p className="py-12 text-center text-muted-foreground">
          No recordings yet. Recordings of your calls will show up here after they end.
        </p>
      )}
    </div>
  );
}
export default RecordingsPage;
