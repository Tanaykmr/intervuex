"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import InterviewerInterviews from "@/components/InterviewerInterviews";

function DashboardPage() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="mt-1 text-muted-foreground">Review interviews, leave comments and record results</p>
        </div>
        <Button asChild>
          <Link href="/schedule">Schedule Interview</Link>
        </Button>
      </div>

      <InterviewerInterviews />
    </div>
  );
}
export default DashboardPage;
