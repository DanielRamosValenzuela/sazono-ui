"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useErrorCopy } from "@/shared/lib/error-copy";

type RootErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function RootError({ error, reset }: RootErrorProps) {
  const copy = useErrorCopy();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-screen items-center justify-center px-6"
    >
      <div className="flex max-w-md flex-col items-center gap-4 rounded-3xl border border-border/70 bg-card p-8 text-center shadow-lg shadow-primary/8">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <AlertTriangle className="size-6" />
        </span>
        <div>
          <h1 className="text-xl font-semibold">{copy.title}</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {copy.rootDescription}
          </p>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <Button type="button" onClick={reset}>
            {copy.retry}
          </Button>
          <Link href="/" className={cn(buttonVariants({ variant: "ghost" }))}>
            {copy.home}
          </Link>
        </div>
      </div>
    </main>
  );
}
