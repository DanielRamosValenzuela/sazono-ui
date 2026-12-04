import { SearchX } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export default async function LocaleNotFound() {
  const t = await getTranslations("NotFound");

  return (
    <main id="main-content" tabIndex={-1} className="flex min-h-screen items-center justify-center px-6">
      <div className="flex max-w-md flex-col items-center gap-4 rounded-3xl border border-border/70 bg-card p-8 text-center shadow-lg shadow-primary/8">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <SearchX className="size-6" />
        </span>
        <div>
          <h1 className="font-heading text-2xl font-semibold">{t("title")}</h1>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {t("description")}
          </p>
        </div>
        <div className="mt-2 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className={cn(buttonVariants({ size: "lg" }), "h-11 rounded-full px-6")}
          >
            {t("home")}
          </Link>
          <Link
            href="/ingresar"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "h-11 rounded-full px-6"
            )}
          >
            {t("findRestaurant")}
          </Link>
        </div>
      </div>
    </main>
  );
}
