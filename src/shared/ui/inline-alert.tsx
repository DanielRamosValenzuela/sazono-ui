import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type InlineAlertTone = "danger" | "warning" | "info" | "success";

const toneClasses: Record<InlineAlertTone, string> = {
  danger: "border-destructive/25 bg-destructive/8 text-destructive",
  warning: "border-warning/40 bg-warning/10 text-warning",
  info: "border-info/30 bg-info/10 text-info",
  success: "border-success/30 bg-success/10 text-success",
};

type InlineAlertProps = ComponentProps<"div"> & { tone?: InlineAlertTone };

export function InlineAlert({
  tone = "danger",
  role,
  className,
  ...props
}: InlineAlertProps) {
  return (
    <div
      role={role ?? (tone === "danger" ? "alert" : "status")}
      className={cn(
        "rounded-2xl border px-4 py-3 text-sm",
        toneClasses[tone],
        className
      )}
      {...props}
    />
  );
}
