"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { CheckboxRow, FieldHint } from "@/shared/ui/form-controls";

type PickerBranch = { branchId: string; branchName: string };

type ConsolidatedBranchPickerProps = {
  branches: PickerBranch[];
  excluded: string[];
  onChange: (excluded: string[]) => void;
};

export function ConsolidatedBranchPicker({
  branches,
  excluded,
  onChange,
}: ConsolidatedBranchPickerProps) {
  const t = useTranslations("Consolidated");
  const selectedCount = branches.filter(
    (branch) => !excluded.includes(branch.branchId),
  ).length;

  const toggle = (branchId: string) =>
    onChange(
      excluded.includes(branchId)
        ? excluded.filter((id) => id !== branchId)
        : [...excluded, branchId],
    );

  return (
    <fieldset className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <legend className="text-sm font-medium">{t("branchesLegend")}</legend>
        <Button
          type="button"
          variant="outline"
          className="h-11"
          disabled={excluded.length === 0}
          onClick={() => onChange([])}
        >
          {t("branchesAll")}
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {branches.map((branch) => {
          const checked = !excluded.includes(branch.branchId);

          return (
            <CheckboxRow key={branch.branchId}>
              <input
                type="checkbox"
                className="size-5 shrink-0 accent-primary"
                checked={checked}
                disabled={checked && selectedCount <= 1}
                onChange={() => toggle(branch.branchId)}
              />
              <span className="min-w-0 flex-1 truncate font-medium">
                {branch.branchName}
              </span>
            </CheckboxRow>
          );
        })}
      </div>
      {selectedCount <= 1 ? (
        <FieldHint>{t("branchesMinOne")}</FieldHint>
      ) : null}
    </fieldset>
  );
}
