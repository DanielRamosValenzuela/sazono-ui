"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: { box: "size-9 text-sm", px: 36 },
  lg: { box: "size-24 text-3xl", px: 96 },
} as const;

type UserAvatarProps = {
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
  size?: keyof typeof SIZES;
  className?: string;
};

export function UserAvatar({
  firstName,
  lastName,
  avatarUrl,
  size = "sm",
  className,
}: UserAvatarProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const { box, px } = SIZES[size];
  const showImage = Boolean(avatarUrl) && failedUrl !== avatarUrl;

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent font-semibold text-accent-foreground uppercase",
        box,
        className
      )}
    >
      {showImage ? (
        <img
          src={avatarUrl!}
          alt=""
          width={px}
          height={px}
          decoding="async"
          className="size-full object-cover"
          onError={() => setFailedUrl(avatarUrl!)}
        />
      ) : (
        <>
          {firstName.charAt(0)}
          {lastName.charAt(0)}
        </>
      )}
    </span>
  );
}
