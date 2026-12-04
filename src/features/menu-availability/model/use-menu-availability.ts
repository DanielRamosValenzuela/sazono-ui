"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { menusApi } from "@/shared/api/menus-api";
import type {
  MenuDetail,
  ModifierGroup,
  ModifierOption,
} from "@/shared/types/menu";
import { apiErrorMessage } from "@/shared/lib/api-error-message";

const MENU_CACHE_KEYS = [
  ["menus", "detail"],
  ["orders", "published-menu"],
] as const;

function patchOption(
  option: ModifierOption,
  optionId: string,
  isAvailable: boolean,
): ModifierOption {
  return {
    ...option,
    ...(option.modifierOptionId === optionId ? { isAvailable } : {}),
    ...(option.childGroups
      ? { childGroups: patchGroups(option.childGroups, optionId, isAvailable) }
      : {}),
  };
}

function patchGroups(
  groups: ModifierGroup[],
  optionId: string,
  isAvailable: boolean,
): ModifierGroup[] {
  return groups.map((group) => ({
    ...group,
    options: group.options.map((option) =>
      patchOption(option, optionId, isAvailable),
    ),
  }));
}

function patchMenu(
  menu: MenuDetail | null | undefined,
  patch:
    | { kind: "item"; id: string; isAvailable: boolean }
    | { kind: "option"; id: string; isAvailable: boolean },
) {
  if (!menu || !Array.isArray(menu.categories)) {
    return menu;
  }
  return {
    ...menu,
    categories: menu.categories.map((category) => ({
      ...category,
      items: category.items.map((item) =>
        patch.kind === "item"
          ? item.menuItemId === patch.id
            ? { ...item, isAvailable: patch.isAvailable }
            : item
          : {
              ...item,
              modifierGroups: patchGroups(
                item.modifierGroups,
                patch.id,
                patch.isAvailable,
              ),
            },
      ),
    })),
  };
}

export function useMenuAvailability(accessToken: string) {
  const t = useTranslations("MenuAvailability");
  const queryClient = useQueryClient();
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(new Set());

  const setPending = (id: string, pending: boolean) =>
    setPendingIds((current) => {
      const next = new Set(current);
      if (pending) {
        next.add(id);
      } else {
        next.delete(id);
      }
      return next;
    });

  async function apply(
    kind: "item" | "option",
    id: string,
    name: string,
    isAvailable: boolean,
    withUndo: boolean,
  ) {
    setPending(id, true);
    try {
      if (kind === "item") {
        await menusApi.setMenuItemAvailability(accessToken, id, isAvailable);
      } else {
        await menusApi.setModifierOptionAvailability(
          accessToken,
          id,
          isAvailable,
        );
      }
      for (const queryKey of MENU_CACHE_KEYS) {
        queryClient.setQueriesData<MenuDetail | null>({ queryKey }, (menu) =>
          patchMenu(menu, { kind, id, isAvailable }),
        );
      }
      void queryClient.invalidateQueries({
        queryKey: ["menus", "modifier-groups"],
      });
      void queryClient.invalidateQueries({ queryKey: ["menus", "detail"] });
      void queryClient.invalidateQueries({
        queryKey: ["orders", "published-menu"],
      });
      toast.success(
        t(isAvailable ? "enabledToast" : "disabledToast", { name }),
        withUndo
          ? {
              action: {
                label: t("undo"),
                onClick: () => {
                  void apply(kind, id, name, !isAvailable, false);
                },
              },
            }
          : undefined,
      );
    } catch (error) {
      toast.error(apiErrorMessage(error, t("error")));
    } finally {
      setPending(id, false);
    }
  }

  return {
    pendingIds,
    toggleItem: (id: string, name: string, isAvailable: boolean) =>
      apply("item", id, name, isAvailable, true),
    toggleOption: (id: string, name: string, isAvailable: boolean) =>
      apply("option", id, name, isAvailable, true),
  };
}
