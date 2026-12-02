import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: string;
  hint?: string;
  footer?: ReactNode;
  icon?: ReactNode;
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  className?: string;
};

const sizeClasses = {
  sm: { card: "p-4", value: "mt-1.5 text-2xl", skeleton: "mt-3 h-8 w-24" },
  md: { card: "p-5", value: "mt-2 text-3xl", skeleton: "mt-3 h-9 w-28" },
  lg: { card: "p-5", value: "mt-2 text-4xl", skeleton: "mt-3 h-10 w-32" },
} as const;

export function StatCard({
  label,
  value,
  hint,
  footer,
  icon,
  size = "md",
  isLoading = false,
  className,
}: StatCardProps) {
  const sizing = sizeClasses[size];

  return (
    <article
      className={cn(
        "rounded-3xl border border-border/70 bg-card shadow-sm",
        sizing.card,
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        {icon ? (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary [&_svg]:size-4">
            {icon}
          </span>
        ) : null}
      </div>

      {isLoading ? (
        <Skeleton className={sizing.skeleton} />
      ) : (
        <p
          className={cn(
            "font-heading font-bold tracking-tight tabular-nums",
            sizing.value
          )}
        >
          {value}
        </p>
      )}

      {hint && !isLoading ? (
        <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>
      ) : null}

      {footer !== undefined && !isLoading ? (
        <div className="mt-1.5 min-h-4 text-xs text-muted-foreground">
          {footer}
        </div>
      ) : null}
    </article>
  );
}
