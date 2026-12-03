import { ChefHat } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function AdminShellLoading() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 pt-[var(--safe-top)] backdrop-blur">
        <div className="flex items-center gap-3 pr-[max(1rem,var(--safe-right))] pl-[max(1rem,var(--safe-left))] py-3 sm:px-6">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <ChefHat className="size-4" />
          </div>
          <p className="font-heading text-base font-bold">Sazono</p>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl space-y-6 px-6 py-10">
        <Skeleton className="h-10 w-56" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <Skeleton className="h-72 w-full" />
      </main>
    </div>
  );
}
