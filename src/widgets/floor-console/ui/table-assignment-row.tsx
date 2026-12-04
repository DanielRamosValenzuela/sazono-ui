"use client";

import { Lock, UserCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { SelectInput } from "@/shared/ui/form-controls";

type TableAssignmentRowProps = {
  canReassignAnyone: boolean;
  currentUserId: string;
  assignedStaffUserId: string | null;
  assignedStaffName?: string | null;
  assignableStaffOptions: { staffUserId: string; name: string }[];
  isStaffListLoading: boolean;
  isAssigning: boolean;
  onAssign: (staffUserId?: string) => void | Promise<void>;
};

export function TableAssignmentRow({
  canReassignAnyone,
  currentUserId,
  assignedStaffUserId,
  assignedStaffName,
  assignableStaffOptions,
  isStaffListLoading,
  isAssigning,
  onAssign,
}: TableAssignmentRowProps) {
  const t = useTranslations("FloorConsole");
  const tAssignment = useTranslations("FloorAssignment");
  const isMine = assignedStaffUserId === currentUserId;
  const isOther = assignedStaffUserId !== null && !isMine;
  const knownName =
    assignedStaffName ??
    assignableStaffOptions.find(
      (option) => option.staffUserId === assignedStaffUserId
    )?.name ??
    null;
  const takeButton = (
    <Button
      type="button"
      size="sm"
      variant="outline"
      className="ml-auto min-h-11 pointer-fine:min-h-0"
      disabled={isAssigning}
      onClick={() => onAssign(undefined)}
    >
      {isAssigning ? <Spinner /> : <UserCheck className="size-3.5" />}
      {t("takeTableAction")}
    </Button>
  );

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border/70 bg-background/55 p-3">
      <span className="text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">
        {t("assignedLabel")}
      </span>
      {canReassignAnyone ? (
        <>
          <SelectInput
            value={assignedStaffUserId ?? ""}
            disabled={isAssigning}
            onChange={(event) => {
              const value = event.target.value;
              if (value) {
                onAssign(value);
              }
            }}
            className="h-9 flex-1 basis-40"
          >
            <option value="" disabled>
              {t("assignedSelectPlaceholder")}
            </option>
            {assignedStaffUserId &&
            !assignableStaffOptions.some(
              (option) => option.staffUserId === assignedStaffUserId
            ) ? (
              <option value={assignedStaffUserId}>
                {isStaffListLoading
                  ? t("assignedLoadingOption")
                  : t("assignedStaleOption")}
              </option>
            ) : null}
            {assignableStaffOptions.map((option) => (
              <option key={option.staffUserId} value={option.staffUserId}>
                {option.name}
              </option>
            ))}
          </SelectInput>
          {isOther ? takeButton : null}
        </>
      ) : isOther ? (
        <div className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
          <span className="flex items-center gap-1.5 text-sm font-medium">
            <Lock className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
            {knownName
              ? tAssignment("attendedBy", { name: knownName })
              : tAssignment("attendedByOther")}
          </span>
          <span className="text-xs text-muted-foreground">
            {tAssignment("readOnlyHint")}
          </span>
        </div>
      ) : (
        <>
          <span className="text-sm font-medium">
            {assignedStaffUserId === null
              ? t("assignedUnassigned")
              : t("assignedToMe")}
          </span>
          {!isMine ? takeButton : null}
        </>
      )}
    </div>
  );
}
