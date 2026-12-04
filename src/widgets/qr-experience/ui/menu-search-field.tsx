"use client";

import { Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { TextInput } from "@/shared/ui/form-controls";

type MenuSearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
};

export function MenuSearchField({ value, onChange }: MenuSearchFieldProps) {
  const t = useTranslations("QrPage");

  return (
    <div role="search" className="relative px-5 pt-4">
      <Search
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-8 mt-2 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <TextInput
        type="search"
        value={value}
        enterKeyHint="search"
        autoComplete="off"
        aria-label={t("menu_searchLabel")}
        placeholder={t("menu_searchPlaceholder")}
        className="rounded-full pr-12 pl-10 [&::-webkit-search-cancel-button]:hidden"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && value) {
            event.preventDefault();
            onChange("");
          }
        }}
      />
      {value ? (
        <button
          type="button"
          aria-label={t("menu_searchClear")}
          onClick={() => onChange("")}
          className="absolute top-1/2 right-5 mt-2 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <X aria-hidden className="size-4" />
        </button>
      ) : null}
    </div>
  );
}
