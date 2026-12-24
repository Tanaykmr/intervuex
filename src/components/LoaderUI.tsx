import { LoaderIcon } from "lucide-react";

function LoaderUI() {
  return (
    <div role="status" className="flex h-[calc(100dvh-4rem-1px)] items-center justify-center">
      <LoaderIcon className="size-8 animate-spin text-muted-foreground" aria-hidden="true" />
      <span className="sr-only">Loading</span>
    </div>
  );
}
export default LoaderUI;
