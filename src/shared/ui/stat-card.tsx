import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: string;
  hint?: string;
  footer?: ReactNode;
  icon?: ReactNode;
  size?: "xs" | "sm" | "md" | "lg";
  isLoading?: boolean;
  className?: string;
};

const sizeClasses = {
  xs: {
    card: "p-3 sm:p-4",
    label: "text-xs leading-tight sm:text-sm",
    icon: "max-sm:hidden",
    value: "mt-1 text-xl sm:mt-1.5 sm:text-2xl",
    skeleton: "mt-2 h-8 w-16",
  },
  sm: { card: "p-4", label: "text-sm", icon: "", value: "mt-1.5 text-2xl", skeleton: "mt-3 h-8 w-24" },
  md: { card: "p-5", label: "text-sm", icon: "", value: "mt-2 text-3xl", skeleton: "mt-3 h-9 w-28" },
  lg: { card: "p-5", label: "text-sm", icon: "", value: "mt-2 text-4xl", skeleton: "mt-3 h-10 w-32" },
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
        <p className={cn("font-medium text-muted-foreground", sizing.label)}>{label}</p>
        {icon ? (
          <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary [&_svg]:size-4", sizing.icon)}>
            {icon}
          </span>
        ) : null}
      </div>

      {isLoading ? (
        <Skeleton className={sizing.skeleton} />
      ) : (
        <p
          className={cn(
            "reveal font-heading font-bold tracking-tight tabular-nums",
            sizing.value
          )}
        >
          {value}
        </p>
      )}

      {hint && !isLoading ? (
        <p className="reveal mt-1.5 text-xs text-muted-foreground">{hint}</p>
      ) : null}

      {footer !== undefined && !isLoading ? (
        <div className="reveal mt-1.5 min-h-4 text-xs text-muted-foreground">
          {footer}
        </div>
      ) : null}
    </article>
  );
}
