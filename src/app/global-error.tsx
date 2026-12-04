"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useErrorCopy } from "@/shared/lib/error-copy";
import { getThemeBootstrapScript } from "@/shared/lib/theme-config";
import "./globals.css";

type GlobalErrorProps = {
  error: Error & { digest?: string };
  unstable_retry: () => void;
};

export default function GlobalError({ error, unstable_retry }: GlobalErrorProps) {
  const copy = useErrorCopy();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang={copy.language} data-theme="light" suppressHydrationWarning>
      <body className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground antialiased">
        <script
          dangerouslySetInnerHTML={{ __html: getThemeBootstrapScript() }}
        />
        <main id="main-content" tabIndex={-1} className="flex max-w-md flex-col items-center gap-4 rounded-3xl border border-border/70 bg-card p-8 text-center shadow-lg shadow-primary/8">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <AlertTriangle className="size-6" />
          </span>
          <div>
            <h1 className="text-xl font-semibold">{copy.title}</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {copy.globalDescription}
            </p>
          </div>
          <div className="mt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={() => unstable_retry()}
              className={cn(buttonVariants())}
            >
              {copy.retry}
            </button>
            <Link href="/" className={cn(buttonVariants({ variant: "ghost" }))}>
              {copy.home}
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
