"use client";

import { useTranslations } from "next-intl";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { AvailabilitySwitch } from "@/features/menu-availability/ui/availability-switch";
import type { useMenuAvailability } from "@/features/menu-availability/model/use-menu-availability";
import type { MenuItemDetail, ModifierGroup } from "@/shared/types/menu";

type Availability = ReturnType<typeof useMenuAvailability>;

type OptionAvailabilityDialogProps = {
  item: MenuItemDetail;
  availability: Availability;
  onClose: () => void;
};

function GroupOptions({
  group,
  depth,
  availability,
}: {
  group: ModifierGroup;
  depth: number;
  availability: Availability;
}) {
  const t = useTranslations("MenuAvailability");

  return (
    <div className={cn(depth > 0 && "ml-4 border-l-2 border-primary/25 pl-3")}>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        {group.name}
      </p>
      <ul className="mt-1 divide-y divide-border/50">
        {group.options.map((option) => (
          <li key={option.modifierOptionId}>
            <div className="flex items-center justify-between gap-3 py-2">
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-sm",
                  !option.isAvailable && "text-muted-foreground line-through",
                )}
              >
                {option.name}
              </span>
              <AvailabilitySwitch
                checked={option.isAvailable}
                disabled={availability.pendingIds.has(option.modifierOptionId)}
                label={t("optionSwitchLabel", { name: option.name })}
                onChange={(next) =>
                  void availability.toggleOption(
                    option.modifierOptionId,
                    option.name,
                    next,
                  )
                }
              />
            </div>
            {(option.childGroups ?? []).map((child) => (
              <GroupOptions
                key={child.modifierGroupId}
                group={child}
                depth={depth + 1}
                availability={availability}
              />
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function OptionAvailabilityDialog({
  item,
  availability,
  onClose,
}: OptionAvailabilityDialogProps) {
  const t = useTranslations("MenuAvailability");

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[88dvh] max-w-lg overflow-y-auto">
        <DialogHeader className="pr-8">
          <DialogTitle>{t("optionsTitle", { name: item.name })}</DialogTitle>
          <DialogDescription>{t("optionsDescription")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {item.modifierGroups.map((group) => (
            <GroupOptions
              key={group.modifierGroupId}
              group={group}
              depth={0}
              availability={availability}
            />
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
