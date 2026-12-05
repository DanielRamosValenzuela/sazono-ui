import type { ReactNode } from "react";
import { KeyRound } from "lucide-react";
import { Card } from "@/components/ui/card";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher";
import { ThemeToggle } from "@/shared/ui/theme-toggle";

type RecoveryFrameProps = {
  title: string;
  subtitle?: string;
  withLocaleSwitcher?: boolean;
  footer?: ReactNode;
  children: ReactNode;
};

export function RecoveryFrame({
  title,
  subtitle,
  withLocaleSwitcher = false,
  footer,
  children,
}: RecoveryFrameProps) {
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="flex min-h-screen flex-col pt-[var(--safe-top)] pb-[var(--safe-bottom)]"
    >
      <div className="flex items-center justify-end gap-2 px-6 pt-6">
        {withLocaleSwitcher ? <LocaleSwitcher /> : null}
        <ThemeToggle />
      </div>

      <div className="flex flex-1 items-center justify-center px-6 pb-16">
        <div className="w-full max-w-md">
          <div className="flex flex-col items-center text-center">
            <div className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/25">
              <KeyRound className="size-7" />
            </div>
            <h1 className="mt-5 font-heading text-3xl font-bold tracking-tight">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                {subtitle}
              </p>
            ) : null}
          </div>

          <Card variant="hero" className="mt-8 gap-4 px-6 py-6 sm:px-8 sm:py-8">
            {children}
          </Card>

          {footer ? (
            <div className="mt-6 flex flex-col items-center text-center text-sm">
              {footer}
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}

export const recoveryLinkClass =
  "inline-flex min-h-11 items-center font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline";
