"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Languages } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { routing } from "@/i18n/routing";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

type LocaleSwitcherVariant = "pill" | "field";

type LocaleSwitcherProps = {
  variant?: LocaleSwitcherVariant;
  id?: string;
};

function languageName(locale: string) {
  const name = new Intl.DisplayNames([locale], { type: "language" }).of(locale) ?? locale;

  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
}

function LocaleSwitcherView({
  search,
  variant = "pill",
  id,
}: LocaleSwitcherProps & { search: string }) {
  const t = useTranslations("Shared");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const change = (next: string) => {
    const path = pathname === "/" ? "" : pathname;

    router.replace(`/${next}${path}${search ? `?${search}` : ""}`);
  };

  const options = routing.locales.map((option) => (
    <option key={option} value={option} lang={option}>
      {languageName(option)}
    </option>
  ));

  if (variant === "field") {
    return (
      <div className="relative w-full">
        <select
          id={id}
          value={locale}
          aria-label={t("localeLabel")}
          onChange={(event) => change(event.target.value)}
          className="flex h-11 w-full cursor-pointer appearance-none rounded-xl border border-input bg-background/85 pr-9 pl-3 text-sm text-foreground shadow-sm outline-none transition focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {options}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground"
        />
      </div>
    );
  }

  return (
    <div className="relative inline-flex items-center rounded-full border border-border/70 bg-card/80 backdrop-blur">
      <Languages
        aria-hidden="true"
        className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
      />
      <select
        id={id}
        value={locale}
        aria-label={t("localeLabel")}
        onChange={(event) => change(event.target.value)}
        className={cn(
          "h-10 cursor-pointer appearance-none rounded-full bg-transparent pr-8 pl-9 text-sm font-medium text-foreground outline-none transition hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 pointer-coarse:h-11"
        )}
      >
        {options}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-3 size-4 text-muted-foreground"
      />
    </div>
  );
}

function LocaleSwitcherWithQuery(props: LocaleSwitcherProps) {
  const search = useSearchParams().toString();

  return <LocaleSwitcherView search={search} {...props} />;
}

export function LocaleSwitcher(props: LocaleSwitcherProps) {
  return (
    <Suspense fallback={<LocaleSwitcherView search="" {...props} />}>
      <LocaleSwitcherWithQuery {...props} />
    </Suspense>
  );
}
