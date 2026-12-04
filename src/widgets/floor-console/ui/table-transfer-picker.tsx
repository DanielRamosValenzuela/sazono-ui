"use client";

import { useId, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { TableZone } from "@/shared/types/floor";
import { EmptyState } from "@/shared/ui/empty-state";
import { TextInput } from "@/shared/ui/form-controls";

export type TransferPickerOption = {
  tableId: string;
  code: string;
  name: string;
  zoneId: string | null;
  detail?: ReactNode;
};

type TransferPickerProps = {
  legend: string;
  emptyText: string;
  options: TransferPickerOption[];
  zones: TableZone[];
  value: string;
  disabled?: boolean;
  onChange: (tableId: string) => void;
};

const FILTER_THRESHOLD = 8;

function matches(option: TransferPickerOption, term: string) {
  const needle = term.trim().toLocaleLowerCase();
  if (!needle) {
    return true;
  }
  return (
    option.name.toLocaleLowerCase().includes(needle) ||
    option.code.toLocaleLowerCase().includes(needle)
  );
}

export function TransferPicker({
  legend,
  emptyText,
  options,
  zones,
  value,
  disabled = false,
  onChange,
}: TransferPickerProps) {
  const t = useTranslations("FloorConsole");
  const groupName = useId();
  const [term, setTerm] = useState("");

  const groups = useMemo(() => {
    const zoneById = new Map(zones.map((zone) => [zone.zoneId, zone.name]));
    const buckets = new Map<string, { label: string; items: TransferPickerOption[] }>();
    for (const option of options.filter((entry) => matches(entry, term))) {
      const key = option.zoneId && zoneById.has(option.zoneId) ? option.zoneId : "";
      const label = key ? (zoneById.get(key) ?? "") : t("moveZoneNone");
      const bucket = buckets.get(key) ?? { label, items: [] };
      bucket.items.push(option);
      buckets.set(key, bucket);
    }
    return [...buckets.entries()]
      .sort(([left, a], [right, b]) => {
        if (left === "" || right === "") {
          return left === "" ? 1 : -1;
        }
        return a.label.localeCompare(b.label, undefined, { numeric: true });
      })
      .map(([key, bucket]) => ({
        key,
        label: bucket.label,
        items: [...bucket.items].sort((a, b) =>
          a.code.localeCompare(b.code, undefined, { numeric: true }),
        ),
      }));
  }, [options, zones, term, t]);

  if (options.length === 0) {
    return <EmptyState description={emptyText} />;
  }

  return (
    <div className="grid gap-3">
      {options.length > FILTER_THRESHOLD ? (
        <TextInput
          type="search"
          aria-label={t("moveFilterLabel")}
          placeholder={t("moveFilterLabel")}
          value={term}
          disabled={disabled}
          onChange={(event) => setTerm(event.target.value)}
        />
      ) : null}
      <fieldset
        className="grid max-h-[40dvh] min-w-0 gap-3 overflow-y-auto pr-1"
        disabled={disabled}
      >
        <legend className="sr-only">{legend}</legend>
        {groups.length === 0 ? (
          <p role="status" className="text-sm text-muted-foreground">
            {t("moveNoResults")}
          </p>
        ) : null}
        {groups.map((group) => (
          <div key={group.key || "none"} className="grid gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              {group.label}
            </p>
            {group.items.map((option) => (
              <label
                key={option.tableId}
                className={cn(
                  "flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-3 py-2 text-sm text-foreground transition",
                  "hover:bg-muted/60 has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60",
                )}
              >
                <input
                  type="radio"
                  name={groupName}
                  value={option.tableId}
                  checked={value === option.tableId}
                  onChange={() => onChange(option.tableId)}
                  className="peer sr-only"
                />
                <span className="min-w-0 break-words font-medium">{option.name}</span>
                {option.detail ? (
                  <span className="flex shrink-0 flex-wrap items-center justify-end gap-2 text-xs text-muted-foreground">
                    {option.detail}
                  </span>
                ) : null}
              </label>
            ))}
          </div>
        ))}
      </fieldset>
    </div>
  );
}
