import Link from "next/link";
import { ModeToggle } from "./ModeToggle";
import { CodeIcon } from "lucide-react";
import { SignedIn, UserButton } from "@clerk/nextjs";

function Navbar() {
  return (
    <nav aria-label="Main" className="border-b px-4 sm:px-6 lg:px-8">
      <div className="mx-auto flex h-16 max-w-7xl items-center">
        <Link
          href="/"
          className="mr-6 flex items-center gap-2 rounded-md font-mono text-2xl font-semibold transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <CodeIcon className="size-8 text-emerald-500" aria-hidden="true" />
          <span className="bg-gradient-to-r from-emerald-600 to-teal-500 bg-clip-text text-transparent">
            IntervueX
          </span>
        </Link>

        <SignedIn>
          <div className="ml-auto flex items-center gap-4">
            <ModeToggle />
            <UserButton />
          </div>
        </SignedIn>
      </div>
    </nav>
  );
}
export default Navbar;
