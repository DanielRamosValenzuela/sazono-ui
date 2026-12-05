"use client";

import { useState, type FormEvent } from "react";
import { Popover } from "@base-ui/react/popover";
import { Bookmark, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import type {
  ReportFilters,
  ReportSort,
  ReportTab,
} from "@/shared/types/reports";
import { TextInput } from "@/shared/ui/form-controls";
import {
  BUILT_IN_VIEWS,
  MAX_SAVED_VIEW_NAME,
  type SavedView,
} from "./report-filters";
import { useSavedViews } from "./use-saved-views";

type SavedViewsMenuProps = {
  branchId: string;
  tab: ReportTab;
  filters: ReportFilters;
  sort: ReportSort;
  canSave: boolean;
  onApply: (view: SavedView) => void;
};


export function SavedViewsMenu({
  branchId,
  tab,
  filters,
  sort,
  canSave,
  onApply,
}: SavedViewsMenuProps) {
  const t = useTranslations("Reports");
  const tv = useTranslations("ReportsSavedViews");
  const tc = useTranslations("ConfirmActions.money");
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const saved = useSavedViews({ branchId, enabled: open });
  const { views, limit } = saved;

  const remove = (view: SavedView) => {
    void saved.remove(view);
    toast(tc("reports-saved-view-delete.title"), {
      description: tc("reports-saved-view-delete.description", {
        name: view.name,
      }),
      duration: 6000,
      action: {
        label: tc("reports-saved-view-delete.confirm"),
        onClick: () => void saved.restore(view),
      },
    });
  };

  const apply = (view: SavedView) => {
    onApply(view);
    setOpen(false);
  };

  const trimmed = name.trim();
  const isReplacement = views.some(
    (view) => view.name.trim().toLowerCase() === trimmed.toLowerCase(),
  );
  const limitReached = views.length >= limit && !isReplacement;

  const save = async (event: FormEvent) => {
    event.preventDefault();

    if (!trimmed || !canSave || saved.isSaving || limitReached) {
      return;
    }

    const result = await saved.save({
      name: trimmed,
      tab: tab === "dailyZ" ? null : tab,
      filters,
      sort,
    });

    if (result) {
      toast.success(
        tv(result.replaced ? "views.replaced" : "views.saved", {
          name: result.name,
        }),
      );
      setName("");
    }
  };

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        render={
          <Button
            variant="outline"
            className="h-11 max-sm:w-11 max-sm:px-0 pointer-fine:sm:h-9"
          >
            <Bookmark />
            <span className="sr-only sm:not-sr-only">{t("views.title")}</span>
          </Button>
        }
      />
      <Popover.Portal>
        <Popover.Positioner sideOffset={8} align="start" className="z-50">
          <Popover.Popup className="w-80 max-w-[calc(100vw-2rem)] space-y-3 rounded-2xl border border-border bg-popover p-3 text-popover-foreground shadow-lg outline-none">
            <div>
              <p className="px-1 pb-1 text-xs font-semibold text-muted-foreground">
                {t("views.quick")}
              </p>
              <ul>
                {BUILT_IN_VIEWS.map((view) => (
                  <li key={view.id}>
                    <button
                      type="button"
                      className="min-h-10 w-full cursor-pointer rounded-lg px-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                      onClick={() => apply(view)}
                    >
                      {t(`views.${view.labelKey}`)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="px-1 pb-1 text-xs font-semibold text-muted-foreground">
                {t("views.mine")}
              </p>
              {saved.isPending ? (
                <div
                  className="space-y-1"
                  aria-busy="true"
                  aria-label={tv("views.loading")}
                >
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
              ) : saved.isError ? (
                <div
                  role="alert"
                  className="space-y-2 px-1 text-sm text-destructive"
                >
                  <p>{tv("views.loadError")}</p>
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11"
                    onClick={saved.refetch}
                  >
                    {t("retry")}
                  </Button>
                </div>
              ) : views.length === 0 ? (
                <p className="px-2 py-1 text-sm text-muted-foreground">
                  {t("views.empty")}
                </p>
              ) : (
                <ul className="max-h-48 overflow-auto">
                  {views.map((view) => (
                    <li key={view.id} className="flex items-center gap-1">
                      <button
                        type="button"
                        className="min-h-10 min-w-0 flex-1 cursor-pointer truncate rounded-lg px-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                        onClick={() => apply(view)}
                      >
                        {view.name}
                      </button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-11 shrink-0 text-muted-foreground pointer-fine:sm:size-9"
                        aria-label={t("views.delete", { name: view.name })}
                        onClick={() => remove(view)}
                      >
                        <Trash2 />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <form
              onSubmit={save}
              className="space-y-2 border-t border-border pt-3"
            >
              <label
                htmlFor="reports-view-name"
                className="px-1 text-xs font-semibold text-muted-foreground"
              >
                {t("views.save")}
              </label>
              <div className="flex gap-2">
                <TextInput
                  id="reports-view-name"
                  value={name}
                  maxLength={MAX_SAVED_VIEW_NAME}
                  placeholder={t("views.namePlaceholder")}
                  onChange={(event) => setName(event.target.value)}
                />
                <Button
                  type="submit"
                  className="h-11 shrink-0 rounded-xl"
                  disabled={
                    !trimmed ||
                    !canSave ||
                    saved.isSaving ||
                    saved.isPending ||
                    saved.isError ||
                    limitReached
                  }
                >
                  {saved.isSaving ? <Spinner /> : null}
                  {t("views.saveButton")}
                </Button>
              </div>
              {!canSave ? (
                <p className="px-1 text-xs text-muted-foreground">
                  {t("views.needFilters")}
                </p>
              ) : limitReached ? (
                <p className="px-1 text-xs text-muted-foreground">
                  {t("views.limit")}
                </p>
              ) : null}
              {saved.mode === "device" ? (
                <p className="px-1 text-xs text-muted-foreground">
                  {tv("views.deviceOnly")}
                </p>
              ) : null}
            </form>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
