"use client";

import type { KeyboardEvent } from "react";
import { cn } from "@/lib/utils";

type StatusTab<T extends string> = {
  id: T;
  label: string;
  count?: number;
};

type StatusTabsProps<T extends string> = {
  tabs: readonly StatusTab<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
};

const tabDomId = (id: string) => `kitchen-status-tab-${id}`;

export function StatusTabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  className,
}: StatusTabsProps<T>) {
  const handleKeyDown = (event: KeyboardEvent, index: number) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;

    if (step === 0) {
      return;
    }

    event.preventDefault();
    const next = tabs[(index + step + tabs.length) % tabs.length].id;
    onChange(next);
    document.getElementById(tabDomId(next))?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        "grid grid-cols-3 gap-1 rounded-3xl border border-border/70 bg-card/80 p-1",
        className
      )}
    >
      {tabs.map((tab, index) => {
        const selected = tab.id === value;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={tabDomId(tab.id)}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              "flex min-h-12 min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full px-1.5 py-1 text-center text-sm leading-tight font-semibold transition-colors",
              selected
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <span className="min-w-0 break-words">{tab.label}</span>
            {tab.count === undefined ? null : (
              <span
                className={cn(
                  "inline-flex min-w-6 items-center justify-center rounded-full px-1.5 text-sm tabular-nums",
                  selected ? "bg-primary-foreground/20" : "bg-muted text-foreground"
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
