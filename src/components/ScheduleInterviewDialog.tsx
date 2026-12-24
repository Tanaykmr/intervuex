"use client";

import { useUser } from "@clerk/nextjs";
import { useStreamVideoClient } from "@stream-io/video-react-sdk";
import { useMutation, useQuery } from "convex/react";
import { useRef, useState } from "react";
import { startOfDay } from "date-fns";
import { api } from "../../convex/_generated/api";
import toast from "react-hot-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import TimePicker from "@/components/TimePicker";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import UserInfo from "@/components/UserInfo";
import { Loader2Icon, XIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";

type Props = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
};

type FieldErrors = Partial<Record<"title" | "candidate" | "interviewers" | "time", string>>;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-destructive">
      {message}
    </p>
  );
}

export default function ScheduleInterviewDialog({ open, onOpenChange }: Props) {
  const client = useStreamVideoClient();
  const { user } = useUser();
  const [isCreating, setIsCreating] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const titleRef = useRef<HTMLInputElement>(null);
  const candidateRef = useRef<HTMLButtonElement>(null);

  const users = useQuery(api.users.getUsers) ?? [];
  const createInterview = useMutation(api.interviews.createInterview);

  const candidates = users.filter((u) => u.role === "candidate");
  const interviewers = users.filter((u) => u.role === "interviewer");

  const emptyForm = () => ({
    title: "",
    description: "",
    date: new Date(),
    startTime: "09:00",
    endTime: "09:30",
    candidateId: "",
    interviewerIds: user?.id ? [user.id] : [],
  });
  const [formData, setFormData] = useState(emptyForm);

  const addInterviewer = (interviewerId: string) => {
    if (!formData.interviewerIds.includes(interviewerId)) {
      setFormData((prev) => ({ ...prev, interviewerIds: [...prev.interviewerIds, interviewerId] }));
    }
  };
  const removeInterviewer = (interviewerId: string) => {
    if (interviewerId === user?.id) return;
    setFormData((prev) => ({
      ...prev,
      interviewerIds: prev.interviewerIds.filter((id) => id !== interviewerId),
    }));
  };

  const selectedInterviewers = interviewers.filter((i) => formData.interviewerIds.includes(i.clerkId));
  const availableInterviewers = interviewers.filter((i) => !formData.interviewerIds.includes(i.clerkId));

  const toDate = (day: Date, time: string) => {
    const [h, m] = time.split(":");
    const d = new Date(day);
    d.setHours(parseInt(h), parseInt(m), 0, 0);
    return d;
  };

  const validate = () => {
    const next: FieldErrors = {};
    if (!formData.title.trim()) next.title = "Enter a title for the interview.";
    if (!formData.candidateId) next.candidate = "Select a candidate.";
    if (formData.interviewerIds.length === 0) next.interviewers = "Add at least one interviewer.";
    if (toDate(formData.date, formData.endTime) <= toDate(formData.date, formData.startTime)) {
      next.time = "End time must be after start time.";
    }
    setErrors(next);
    if (next.title) titleRef.current?.focus();
    else if (next.candidate) candidateRef.current?.focus();
    return Object.keys(next).length === 0;
  };

  const scheduleMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !user) return;
    if (!validate()) return;

    setIsCreating(true);
    try {
      const { title, description, date, startTime, endTime, candidateId, interviewerIds } = formData;
      const start = toDate(date, startTime);
      const end = toDate(date, endTime);
      const id = crypto.randomUUID();
      const call = client.call("default", id);
      await call.getOrCreate({
        data: {
          starts_at: start.toISOString(),
          custom: { description: title.trim(), additionalDetails: description },
        },
      });
      await createInterview({
        title: title.trim(),
        description,
        startTime: start.getTime(),
        endTime: end.getTime(),
        status: "upcoming",
        streamCallId: id,
        candidateId,
        interviewerIds,
      });
      toast.success("Interview scheduled");
      onOpenChange(false);
      setFormData(emptyForm());
      setErrors({});
    } catch (error) {
      console.error(error);
      toast.error("Failed to schedule interview. Please try again.");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Schedule Interview</DialogTitle>
          <DialogDescription>Pick a candidate, interviewers and a time slot.</DialogDescription>
        </DialogHeader>

        <form noValidate onSubmit={scheduleMeeting} className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="interview-title">Title</Label>
            <Input
              ref={titleRef}
              id="interview-title"
              name="title"
              className="aria-[invalid=true]:border-destructive"
              autoComplete="off"
              placeholder="e.g. Frontend Engineer, Round 1"
              value={formData.title}
              aria-invalid={!!errors.title}
              aria-describedby={errors.title ? "interview-title-error" : undefined}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            />
            <FieldError id="interview-title-error" message={errors.title} />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="interview-description">Description</Label>
            <Textarea
              id="interview-description"
              name="description"
              placeholder="What will this interview cover?"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="interview-candidate">Candidate</Label>
            <Select
              value={formData.candidateId}
              onValueChange={(candidateId) => setFormData({ ...formData, candidateId })}
            >
              <SelectTrigger
                ref={candidateRef}
                id="interview-candidate"
                className="aria-[invalid=true]:border-destructive"
                aria-invalid={!!errors.candidate}
                aria-describedby={errors.candidate ? "interview-candidate-error" : undefined}
              >
                <SelectValue placeholder="Select candidate" />
              </SelectTrigger>
              <SelectContent>
                {candidates.length === 0 ? (
                  <p className="px-2 py-1.5 text-sm text-muted-foreground">No candidates have signed up yet</p>
                ) : (
                  candidates.map((candidate) => (
                    <SelectItem key={candidate.clerkId} value={candidate.clerkId}>
                      <UserInfo user={candidate} />
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            <FieldError id="interview-candidate-error" message={errors.candidate} />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="interview-add-interviewer">Interviewers</Label>
            {selectedInterviewers.length > 0 && (
              <ul className="flex flex-wrap gap-2" aria-label="Selected interviewers">
                {selectedInterviewers.map((interviewer) => (
                  <li
                    key={interviewer.clerkId}
                    className="inline-flex items-center gap-1 rounded-md bg-secondary py-1 pl-2 pr-1 text-sm"
                  >
                    <UserInfo user={interviewer} />
                    {interviewer.clerkId !== user?.id && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-6 hover:text-destructive"
                        aria-label={`Remove ${interviewer.name}`}
                        onClick={() => removeInterviewer(interviewer.clerkId)}
                      >
                        <XIcon aria-hidden="true" />
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {availableInterviewers.length > 0 && (
              <Select value="" onValueChange={addInterviewer}>
                <SelectTrigger id="interview-add-interviewer">
                  <SelectValue placeholder="Add interviewer" />
                </SelectTrigger>
                <SelectContent>
                  {availableInterviewers.map((interviewer) => (
                    <SelectItem key={interviewer.clerkId} value={interviewer.clerkId}>
                      <UserInfo user={interviewer} />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <FieldError id="interview-interviewers-error" message={errors.interviewers} />
          </div>

          <div role="group" aria-labelledby="interview-date-label" className="flex flex-col gap-2">
            <span id="interview-date-label" className="text-sm font-medium leading-none">
              Date
            </span>
            <Calendar
              mode="single"
              selected={formData.date}
              onSelect={(date) => date && setFormData({ ...formData, date })}
              disabled={(date) => date < startOfDay(new Date())}
              className="mx-auto"
            />
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-4">
              <TimePicker
                label="Start time"
                value={formData.startTime}
                onChange={(v) => setFormData({ ...formData, startTime: v })}
                stepMinutes={5}
              />
              <TimePicker
                label="End time"
                value={formData.endTime}
                onChange={(v) => setFormData({ ...formData, endTime: v })}
                stepMinutes={5}
              />
            </div>
            <FieldError id="interview-time-error" message={errors.time} />
          </div>

          <DialogFooter className="gap-2 pt-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isCreating}>
              {isCreating && <Loader2Icon className="animate-spin" aria-hidden="true" />}
              Schedule Interview
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
