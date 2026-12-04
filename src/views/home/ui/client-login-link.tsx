"use client";

import type { ComponentProps } from "react";
import { Link } from "@/i18n/navigation";
import { useClientReady } from "@/shared/lib/use-client-ready";
import {
  getLastRestaurantSlug,
  restaurantLoginHref,
} from "@/features/admin-session/model/last-restaurant";

export function ClientLoginLink(
  props: Omit<ComponentProps<typeof Link>, "href">,
) {
  const isClientReady = useClientReady();

  return (
    <Link
      {...props}
      href={restaurantLoginHref(isClientReady ? getLastRestaurantSlug() : null)}
    />
  );
}
