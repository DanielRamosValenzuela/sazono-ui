"use client";

import { useEffect, useRef, useState } from "react";
import type { ComponentProps, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";

type ConfirmButtonProps = {
  confirmLabel: string;
  onConfirm: () => void;
  children: ReactNode;
} & Omit<ComponentProps<typeof Button>, "onClick" | "children">;

export function ConfirmButton({
  confirmLabel,
  onConfirm,
  children,
  variant,
  ...props
}: ConfirmButtonProps) {
  const viewAsLock = useViewAsLock();
  const [isArmed, setIsArmed] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const handleClick = () => {
    if (isArmed) {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      setIsArmed(false);
      onConfirm();
      return;
    }

    setIsArmed(true);
    timeoutRef.current = setTimeout(() => setIsArmed(false), 4000);
  };

  return (
    <Button
      {...props}
      variant={isArmed ? "destructive" : variant}
      disabled={props.disabled || viewAsLock.locked}
      title={viewAsLock.title ?? props.title}
      onClick={handleClick}
    >
      {isArmed ? confirmLabel : children}
    </Button>
  );
}
