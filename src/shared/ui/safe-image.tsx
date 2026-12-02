"use client";

import { useState, type ComponentProps } from "react";
import Image from "next/image";
import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type SafeImageProps = Omit<ComponentProps<typeof Image>, "src"> & {
  src: string;
};

export function SafeImage({ src, className, onError, alt, ...props }: SafeImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  if (failedSrc === src) {
    return (
      <span
        role={alt ? "img" : undefined}
        aria-label={alt || undefined}
        aria-hidden={alt ? undefined : true}
        className={cn(
          "inline-flex items-center justify-center bg-muted text-muted-foreground",
          className
        )}
      >
        <ImageIcon aria-hidden className="size-1/2" />
      </span>
    );
  }

  return (
    <Image
      {...props}
      src={src}
      alt={alt}
      className={className}
      onError={(event) => {
        setFailedSrc(src);
        onError?.(event);
      }}
    />
  );
}
