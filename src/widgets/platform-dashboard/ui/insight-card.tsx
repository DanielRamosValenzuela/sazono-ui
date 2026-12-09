"use client";

import { useId, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { InlineAlert } from "@/shared/ui/inline-alert";

type InsightCardProps = {
  title: string;
  description: string;
  isLoading: boolean;
  isError: boolean;
  errorMessage: string;
  onRetry: () => void;
  children: ReactNode;
};

export function InsightCard({
  title,
  description,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  children,
}: InsightCardProps) {
  const t = useTranslations("RestaurantDetail");
  const headingId = useId();

  return (
    <Card
      variant="plain"
      as="section"
      aria-labelledby={headingId}
      className="min-w-0 p-6"
    >
      <h2 id={headingId} className="text-lg font-semibold">
        {title}
      </h2>
      <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
        {description}
      </p>
      <div className="mt-4" aria-busy={isLoading}>
        {isLoading ? (
          <div className="space-y-3" role="status" aria-label={t("insights.loading")}>
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : isError ? (
          <InlineAlert className="flex flex-wrap items-center justify-between gap-3">
            <span>{errorMessage}</span>
            <Button type="button" size="sm" variant="outline" onClick={onRetry}>
              {t("insights.retry")}
            </Button>
          </InlineAlert>
        ) : (
          children
        )}
      </div>
    </Card>
  );
}
