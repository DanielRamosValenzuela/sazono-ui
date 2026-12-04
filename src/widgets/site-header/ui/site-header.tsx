"use client";

import { useState } from "react";
import { ChefHat, Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { LocaleSwitcher } from "@/shared/ui/locale-switcher";
import { ThemeToggle } from "@/shared/ui/theme-toggle";

export function SiteHeader() {
  const t = useTranslations("HomePage");
  const [menuOpen, setMenuOpen] = useState(false);
  const tShared = useTranslations("Shared");

  return (
    <header className="relative z-10 mx-auto w-full max-w-7xl px-4 pt-6 sm:px-10 lg:px-12">
      <nav aria-label={tShared("navMain")} className="flex items-center justify-between gap-2 rounded-full border border-border/70 bg-card/78 px-3 py-3 shadow-lg shadow-primary/8 backdrop-blur sm:px-4">
        <Link href="/" className="flex min-w-0 items-center gap-3 pointer-coarse:min-h-11">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-primary/15 bg-primary text-primary-foreground shadow-md shadow-primary/15">
            <ChefHat className="size-4" />
          </div>
          <div>
            <p className="font-heading text-2xl leading-none">Sazono</p>
            <p className="hidden text-xs uppercase tracking-[0.22em] text-muted-foreground xl:block">
              {t("navTagline")}
            </p>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/#producto"
            className={cn(
              buttonVariants({ variant: "ghost", size: "lg" }),
              "hidden xl:inline-flex"
            )}
          >
            {t("navProduct")}
          </Link>
          <Link
            href="/ingresar"
            className={cn(
              buttonVariants({ variant: "ghost", size: "lg" }),
              "hidden xl:inline-flex"
            )}
          >
            {t("navClient")}
          </Link>
          <div className="hidden items-center gap-2 xl:flex">
            <LocaleSwitcher />
            <ThemeToggle />
          </div>
          <Link
            href="/#contacto"
            className={cn(
              buttonVariants({ size: "lg" }),
              "hidden rounded-full px-4 sm:inline-flex"
            )}
          >
            {t("navCta")}
          </Link>
          <button
            type="button"
            aria-label={t("navOpenMenu")}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
            className={cn(
              buttonVariants({ variant: "outline", size: "icon" }),
              "size-11 rounded-full xl:hidden"
            )}
          >
            <Menu className="size-5" />
          </button>
        </div>
      </nav>

      <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogContent
          showCloseButton={false}
          className="top-0 right-0 left-auto flex h-dvh max-h-none w-[min(20rem,85vw)] max-w-none translate-x-0 translate-y-0 flex-col gap-6 rounded-none rounded-l-2xl p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] data-[ending-style]:translate-x-full data-[ending-style]:scale-100 data-[starting-style]:translate-x-full data-[starting-style]:scale-100 xl:hidden"
        >
          <div className="flex items-center justify-between gap-2">
            <DialogTitle className="text-lg">{t("navMenuTitle")}</DialogTitle>
            <DialogClose
              aria-label={t("navCloseMenu")}
              className={buttonVariants({
                variant: "ghost",
                size: "icon",
                className: "size-11",
              })}
            >
              <X className="size-5" />
            </DialogClose>
          </div>

          <div className="flex flex-col gap-2">
            <Link
              href="/#contacto"
              onClick={() => setMenuOpen(false)}
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-11 rounded-full sm:hidden"
              )}
            >
              {t("navCta")}
            </Link>
            <Link
              href="/#producto"
              onClick={() => setMenuOpen(false)}
              className={cn(
                buttonVariants({ variant: "ghost", size: "lg" }),
                "h-11 justify-start"
              )}
            >
              {t("navProduct")}
            </Link>
            <Link
              href="/ingresar"
              onClick={() => setMenuOpen(false)}
              className={cn(
                buttonVariants({ variant: "ghost", size: "lg" }),
                "h-11 justify-start"
              )}
            >
              {t("navClient")}
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
            <LocaleSwitcher />
            <ThemeToggle className="size-11" />
          </div>
        </DialogContent>
      </Dialog>
    </header>
  );
}
