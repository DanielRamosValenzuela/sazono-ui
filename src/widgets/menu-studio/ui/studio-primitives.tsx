import { AlertCircle } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { EmptyState } from "@/shared/ui/empty-state";
import { formatAppDateTime } from "@/shared/lib/format";
import { isNotBlank, isValidPrice } from "./menu-validation";
import { InlineAlert } from "@/shared/ui/inline-alert";

export function textRules(requiredMessage: string, maxMessage: string, max: number) {
  return {
    validate: (value: string) => isNotBlank(value) || requiredMessage,
    maxLength: { value: max, message: maxMessage },
  };
}

export function priceRules(requiredMessage: string, invalidMessage: string) {
  return {
    validate: (value: string) => {
      if (!isNotBlank(value)) {
        return requiredMessage;
      }
      return isValidPrice(value) || invalidMessage;
    },
  };
}

export function InlineError({
  title,
  description,
  retryLabel,
  onRetry,
}: {
  title: string;
  description: string;
  retryLabel?: string;
  onRetry?: () => void;
}) {
  return (
    <InlineAlert
      role="alert"
      tone="danger"
      className="rounded-4xl p-5 text-base"
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-1 size-5 shrink-0" />
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="mt-2 text-sm leading-7 text-foreground/80">{description}</p>
          {onRetry ? (
            <Button
              type="button"
              variant="outline"
              className="mt-3 min-h-11 rounded-full"
              onClick={onRetry}
            >
              {retryLabel}
            </Button>
          ) : null}
        </div>
      </div>
    </InlineAlert>
  );
}

export function NoticeCard({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string;
  description: string;
  actionHref: "/admin" | "/staff";
  actionLabel: string;
}) {
  return (
    <Card variant="hero">
      <CardHeader>
        <CardTitle className="text-2xl">{title}</CardTitle>
        <CardDescription className="max-w-2xl leading-7">
          {description}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Link
          href={actionHref}
          className="inline-flex h-10 items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:bg-primary/85"
        >
          {actionLabel}
        </Link>
      </CardContent>
    </Card>
  );
}

export function EmptyHint({ children }: { children: React.ReactNode }) {
  return (
    <EmptyState description={children} />
  );
}

export function formatDateTime(locale: string, value: string) {
  return formatAppDateTime(value, locale, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function FieldError({
  id,
  message,
}: {
  id?: string;
  message?: string;
}) {
  if (!message) {
    return null;
  }

  return (
    <p id={id} role="alert" className="text-xs leading-6 text-destructive">
      {message}
    </p>
  );
}
