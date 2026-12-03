"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { DIETARY_TAGS, type DietaryTag } from "@/shared/lib/dietary-tags";

export function DietaryTagBadges({
  tags,
  className,
}: {
  tags?: readonly string[] | null;
  className?: string;
}) {
  const t = useTranslations("DietaryTags");
  const known = DIETARY_TAGS.filter((tag) => tags?.includes(tag));

  if (known.length === 0) {
    return null;
  }

  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {known.map((tag: DietaryTag) => (
        <li key={tag}>
          <Badge variant="outline">{t(tag)}</Badge>
        </li>
      ))}
    </ul>
  );
}
