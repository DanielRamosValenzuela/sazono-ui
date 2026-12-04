import { cn } from "@/lib/utils";

export function FieldError({
  id,
  message,
  className,
}: {
  id: string;
  message?: string | null;
  className?: string;
}) {
  if (!message) {
    return null;
  }

  return (
    <p
      id={id}
      role="alert"
      className={cn("text-xs leading-6 text-destructive", className)}
    >
      {message}
    </p>
  );
}

export function fieldErrorProps(id: string, message?: string | null) {
  return message
    ? { "aria-invalid": true as const, "aria-describedby": id }
    : {};
}
