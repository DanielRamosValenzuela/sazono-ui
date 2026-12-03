"use client";

import type { KeyboardEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

type TabBarProps<T extends string> = {
  tabs: readonly { id: T; label: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  idPrefix: string;
  panelId?: string;
  variant?: "pills" | "segmented";
  className?: string;
};

export function tabId(idPrefix: string, id: string) {
  return `${idPrefix}-tab-${id}`;
}

export function TabBar<T extends string>({
  tabs,
  value,
  onChange,
  label,
  idPrefix,
  panelId,
  variant = "pills",
  className,
}: TabBarProps<T>) {
  const handleKeyDown = (event: KeyboardEvent, index: number) => {
    let next = index;

    if (event.key === "ArrowRight") {
      next = (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      next = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = tabs.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    onChange(tabs[next].id);
    document.getElementById(tabId(idPrefix, tabs[next].id))?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        variant === "segmented"
          ? "grid gap-1 rounded-full border border-border/70 bg-card/80 p-1"
          : "flex gap-2 overflow-x-auto",
        className,
      )}
      style={
        variant === "segmented"
          ? { gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }
          : undefined
      }
    >
      {tabs.map((entry, index) => {
        const selected = value === entry.id;

        return (
          <button
            key={entry.id}
            type="button"
            role="tab"
            id={tabId(idPrefix, entry.id)}
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(entry.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              "min-h-11 shrink-0 cursor-pointer rounded-full text-sm font-medium whitespace-nowrap transition-colors",
              variant === "segmented"
                ? cn(
                    "px-4 font-semibold",
                    selected
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )
                : cn(
                    "border px-4",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card hover:bg-muted",
                  ),
            )}
          >
            {entry.label}
          </button>
        );
      })}
    </div>
  );
}
