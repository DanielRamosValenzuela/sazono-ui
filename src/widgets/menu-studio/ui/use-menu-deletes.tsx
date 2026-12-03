"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ApiError } from "@/shared/api/http-client";
import { menusApi } from "@/shared/api/menus-api";
import { apiErrorMessage } from "@/shared/lib/api-error-message";
import { useConfirm } from "@/shared/ui/confirm-dialog";

type GroupUsage = {
  count: number;
  items: string[];
  inPublishedMenu: boolean;
};

function readGroupUsage(error: ApiError): GroupUsage {
  const details = (error.details ?? {}) as Record<string, unknown>;
  return {
    count: typeof details.count === "number" ? details.count : 0,
    items: Array.isArray(details.items)
      ? details.items.filter((name): name is string => typeof name === "string")
      : [],
    inPublishedMenu: details.inPublishedMenu === true,
  };
}

export function useMenuDeletes(accessToken: string) {
  const t = useTranslations("MenuStudio");
  const queryClient = useQueryClient();
  const { confirm, dialog } = useConfirm();
  const [busyId, setBusyId] = useState<string | null>(null);

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["menus", "list"] }),
      queryClient.invalidateQueries({ queryKey: ["menus", "detail"] }),
      queryClient.invalidateQueries({ queryKey: ["menus", "modifier-groups"] }),
      queryClient.invalidateQueries({ queryKey: ["orders", "published-menu"] }),
    ]);

  const run = async (
    id: string,
    action: () => Promise<unknown>,
    successMessage: string,
    errorMessage: string,
  ) => {
    setBusyId(id);
    try {
      await action();
      await refresh();
      toast.success(successMessage);
      return true;
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        void refresh();
      }
      toast.error(apiErrorMessage(error, errorMessage));
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const deleteItem = async (item: { menuItemId: string; name: string }) => {
    const ok = await confirm({
      title: t("itemDeleteTitle"),
      description: t("itemDeleteDescription", { name: item.name }),
      confirmLabel: t("itemDeleteConfirm"),
      tone: "destructive",
    });
    if (!ok) {
      return false;
    }
    return run(
      item.menuItemId,
      () => menusApi.deleteMenuItem(accessToken, item.menuItemId),
      t("itemDeleteSuccess", { name: item.name }),
      t("itemDeleteError"),
    );
  };

  const deleteCategory = async (category: {
    menuCategoryId: string;
    name: string;
    itemCount: number;
    childCount: number;
  }) => {
    if (category.childCount > 0) {
      toast.error(
        t("categoryDeleteHasChildren", {
          name: category.name,
          count: category.childCount,
        }),
      );
      return false;
    }
    const hasItems = category.itemCount > 0;
    const ok = await confirm({
      title: t("categoryDeleteTitle"),
      description: t("categoryDeleteDescription", { name: category.name }),
      impact: hasItems
        ? t("categoryDeleteImpactItems", { count: category.itemCount })
        : undefined,
      confirmLabel: hasItems
        ? t("categoryDeleteConfirmCascade")
        : t("categoryDeleteConfirm"),
      tone: "destructive",
    });
    if (!ok) {
      return false;
    }
    return run(
      category.menuCategoryId,
      () =>
        menusApi.deleteMenuCategory(
          accessToken,
          category.menuCategoryId,
          hasItems,
        ),
      t("categoryDeleteSuccess", { name: category.name }),
      t("categoryDeleteError"),
    );
  };

  const deleteGroup = async (group: {
    modifierGroupId: string;
    name: string;
  }) => {
    const ok = await confirm({
      title: t("modifierGroupDeleteTitle"),
      description: t("modifierGroupDeleteDescription", { name: group.name }),
      confirmLabel: t("modifierGroupDeleteConfirm"),
      tone: "destructive",
    });
    if (!ok) {
      return false;
    }
    const success = t("modifierGroupDeleteSuccess", { name: group.name });
    const failure = t("modifierGroupDeleteError");
    setBusyId(group.modifierGroupId);
    try {
      await menusApi.deleteModifierGroup(accessToken, group.modifierGroupId);
    } catch (error) {
      if (
        !(error instanceof ApiError) ||
        error.status !== 409 ||
        error.code !== "MODIFIER_GROUP_IN_USE"
      ) {
        setBusyId(null);
        toast.error(apiErrorMessage(error, failure));
        return false;
      }
      const usage = readGroupUsage(error);
      if (usage.inPublishedMenu) {
        setBusyId(null);
        toast.error(
          t("modifierGroupDeleteInPublished", { count: usage.count }),
        );
        return false;
      }
      const detach = await confirm({
        title: t("modifierGroupDetachTitle"),
        description: t("modifierGroupDetachDescription", {
          name: group.name,
          count: usage.count,
        }),
        impact: usage.items.length
          ? t("modifierGroupDetachImpact", {
              items: usage.items.join(", "),
              more: Math.max(0, usage.count - usage.items.length),
            })
          : undefined,
        confirmLabel: t("modifierGroupDetachConfirm"),
        tone: "destructive",
      });
      setBusyId(null);
      if (!detach) {
        return false;
      }
      return run(
        group.modifierGroupId,
        () =>
          menusApi.deleteModifierGroup(
            accessToken,
            group.modifierGroupId,
            true,
          ),
        success,
        failure,
      );
    }
    setBusyId(null);
    await refresh();
    toast.success(success);
    return true;
  };

  const deleteOption = async (option: {
    modifierOptionId: string;
    name: string;
    groupName: string;
    hasChildGroups: boolean;
  }) => {
    const ok = await confirm({
      title: t("modifierOptionDeleteTitle"),
      description: t("modifierOptionDeleteDescription", {
        option: option.name,
        group: option.groupName,
      }),
      impact: option.hasChildGroups
        ? t("modifierOptionDeleteImpactChildren")
        : undefined,
      confirmLabel: t("modifierOptionDeleteConfirm"),
      tone: "destructive",
    });
    if (!ok) {
      return false;
    }
    return run(
      option.modifierOptionId,
      () => menusApi.deleteModifierOption(accessToken, option.modifierOptionId),
      t("modifierOptionDeleteSuccess", { name: option.name }),
      t("modifierOptionDeleteError"),
    );
  };

  return {
    busyId,
    dialog,
    deleteItem,
    deleteCategory,
    deleteGroup,
    deleteOption,
  };
}
