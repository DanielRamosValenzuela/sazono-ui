import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  title?: string;
  description?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
  style?: CSSProperties;
};

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
  style,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-background/45 p-5 text-center text-sm leading-6 text-muted-foreground",
        className
      )}
      style={style}
    >
      {icon ? <span className="[&_svg]:size-7">{icon}</span> : null}
      {title ? <p className="font-medium text-foreground">{title}</p> : null}
      {description ? <p>{description}</p> : null}
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}
