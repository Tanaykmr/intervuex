import Link from "next/link";
import { QuickActionType } from "@/constants";
import { cn } from "@/lib/utils";
import { Card } from "./ui/card";

type ActionCardProps = { action: QuickActionType } & (
  | { href: string; onClick?: never }
  | { onClick: () => void; href?: never }
);

const interactiveClassName =
  "group block rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

function ActionCard({ action, href, onClick }: ActionCardProps) {
  const content = (
    <Card className="relative h-full overflow-hidden transition-[border-color,box-shadow] duration-200 group-hover:border-primary/50 group-hover:shadow-lg">
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-0 bg-gradient-to-br transition-opacity group-hover:opacity-50",
          action.gradient
        )}
      />

      <div className="relative flex flex-col gap-3 p-6">
        <div
          className={cn(
            "flex size-12 items-center justify-center rounded-full transition-transform group-hover:scale-110 motion-reduce:transition-none motion-reduce:group-hover:scale-100",
            action.iconClassName
          )}
        >
          <action.icon className="size-6" aria-hidden="true" />
        </div>

        <div className="flex flex-col gap-1">
          <h3 className="text-xl font-semibold transition-colors group-hover:text-primary">
            {action.title}
          </h3>
          <p className="text-pretty text-sm text-muted-foreground">{action.description}</p>
        </div>
      </div>
    </Card>
  );

  if (href) {
    return (
      <Link href={href} className={interactiveClassName}>
        {content}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} className={interactiveClassName}>
      {content}
    </button>
  );
}

export default ActionCard;
