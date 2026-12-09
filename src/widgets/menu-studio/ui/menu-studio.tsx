"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { NotebookPen } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ApiError } from "@/shared/api/http-client";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { menusApi } from "@/shared/api/menus-api";
import type { AuthenticatedProfile } from "@/shared/types/auth";
import { useRememberedBranch } from "@/shared/lib/use-remembered-branch";
import type {
  CreateMenuCategoryRequest,
  CreateMenuItemRequest,
  CreateMenuRequest,
  CreatePreparationStationRequest,
  MenuDetail,
  MenuSummary,
  ReorderMenuCategoriesRequest,
  ReorderMenuItemsRequest,
  UpdateMenuCategoryRequest,
  UpdateMenuItemRequest,
  UpdatePreparationStationRequest,
  UpsertCategoryTranslationRequest,
  UpsertItemTranslationRequest,
} from "@/shared/types/menu";
import { FieldGroup, FieldLabel, SelectInput } from "@/shared/ui/form-controls";
import { MenuEditorPanel } from "./menu-editor-panel";
import { preloadMenuStudioDialogs } from "./lazy-dialogs";
import { MenuTransferDialog, type TransferDone } from "./menu-transfer-dialog";
import { MenuVersionsPanel } from "./menu-versions-panel";
import { StationsPanel } from "./stations-panel";
import {
  describePublishIssue,
  extractPublishIssues,
} from "./publish-check-panel";
import { InlineError, NoticeCard } from "./studio-primitives";
import { apiErrorMessage } from "@/shared/lib/api-error-message";

interface AdminBranch {
  branchId: string;
  branchName: string;
  branchStatus?: "ACTIVE" | "INACTIVE";
}

function getAdminBranches(profile: AuthenticatedProfile): AdminBranch[] {
  const branchMap = new Map<string, AdminBranch>();

  for (const branchRole of profile.branchRoles) {
    if (branchRole.role !== "ADMIN") {
      continue;
    }

    branchMap.set(branchRole.branchId, {
      branchId: branchRole.branchId,
      branchName: branchRole.branchName,
      branchStatus: branchRole.branchStatus,
    });
  }

  return Array.from(branchMap.values()).sort((left, right) =>
    left.branchName.localeCompare(right.branchName)
  );
}

const LAST_MENU_STORAGE_KEY = "sazono-menu-studio-last-menu";

function readRememberedMenuId(branchId: string) {
  try {
    return (
      window.localStorage.getItem(`${LAST_MENU_STORAGE_KEY}:${branchId}`) ?? ""
    );
  } catch {
    return "";
  }
}

function writeRememberedMenuId(branchId: string, menuId: string) {
  try {
    window.localStorage.setItem(`${LAST_MENU_STORAGE_KEY}:${branchId}`, menuId);
  } catch {}
}

export function MenuStudio() {
  const t = useTranslations("MenuStudio");
  const queryClient = useQueryClient();
  const session = useAdminSession();
  const accessToken = session.accessToken;
  const currentUser = session.user;
  const adminBranches = useMemo(
    () => (currentUser ? getAdminBranches(currentUser) : []),
    [currentUser]
  );

  const [selectedBranchId, setSelectedBranchId] = useRememberedBranch(
    adminBranches.map((branch) => branch.branchId)
  );

  const [rawSelectedMenuId, setSelectedMenuId] = useState("");
  const [stationsOpen, setStationsOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const editorRef = useRef<HTMLDivElement>(null);

  const selectMenu = (menuId: string) => {
    setSelectedMenuId(menuId);
    if (window.matchMedia("(max-width: 1279px)").matches) {
      editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const canQuery =
    session.isClientReady && Boolean(accessToken) && Boolean(selectedBranchId);

  const {
    data: stationsData,
    isLoading: isStationsLoading,
    isError: isStationsError,
    error: stationsError,
    refetch: refetchStations,
  } = useQuery({
    queryKey: ["menus", "stations", selectedBranchId],
    enabled: canQuery,
    retry: false,
    queryFn: () => menusApi.listPreparationStations(accessToken!, selectedBranchId),
  });

  const {
    data: menusData,
    isLoading: isMenusLoading,
    isError: isMenusError,
    error: menusError,
  } = useQuery({
    queryKey: ["menus", "list", selectedBranchId],
    enabled: canQuery,
    retry: false,
    queryFn: () => menusApi.listMenus(accessToken!, selectedBranchId),
  });

  const stations = useMemo(() => stationsData ?? [], [stationsData]);
  const menus = useMemo(() => menusData ?? [], [menusData]);

  const rememberedMenuId = useMemo(
    () => readRememberedMenuId(selectedBranchId),
    [selectedBranchId]
  );
  const selectedMenuId =
    rawSelectedMenuId ||
    (menusData
      ? menus.find((menu) => menu.menuId === rememberedMenuId)?.menuId ||
        menus.find((menu) => menu.status === "DRAFT")?.menuId ||
        menus[0]?.menuId ||
        ""
      : rememberedMenuId);

  useEffect(() => {
    const timeoutId = window.setTimeout(preloadMenuStudioDialogs, 3_000);
    return () => window.clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    if (
      selectedMenuId &&
      menus.some((menu) => menu.menuId === selectedMenuId)
    ) {
      writeRememberedMenuId(selectedBranchId, selectedMenuId);
    }
  }, [menus, selectedBranchId, selectedMenuId]);

  const {
    data: menuDetail,
    isLoading: isMenuDetailLoading,
    isPlaceholderData: isMenuDetailPlaceholder,
    isError: isMenuDetailError,
    refetch: refetchMenuDetail,
  } = useQuery({
    queryKey: ["menus", "detail", selectedMenuId],
    enabled: canQuery && Boolean(selectedMenuId),
    retry: false,
    placeholderData: keepPreviousData,
    queryFn: () => menusApi.getMenuDetail(accessToken!, selectedMenuId),
  });

  const invalidateMenus = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["menus", "list"] }),
      queryClient.invalidateQueries({ queryKey: ["menus", "detail"] }),
      queryClient.invalidateQueries({
        queryKey: ["orders", "published-menu"],
      }),
    ]);

  const transferBranches = useMemo(
    () => adminBranches.filter((branch) => branch.branchStatus !== "INACTIVE"),
    [adminBranches]
  );

  const handleTransferDone = (done: TransferDone) => {
    void invalidateMenus();
    void queryClient.invalidateQueries({ queryKey: ["menus", "stations"] });
    void queryClient.invalidateQueries({ queryKey: ["menus", "modifier-groups"] });
    writeRememberedMenuId(done.branchId, done.menuId);
    setTransferOpen(false);

    if (done.kind === "import" && done.branchId === selectedBranchId) {
      selectMenu(done.menuId);
      toast.success(t("transferImportSuccess", { name: done.menuName }));
      return;
    }

    const message =
      done.kind === "copy"
        ? t("transferCopySuccess", { name: done.menuName, branch: done.branchName })
        : t("transferImportSuccess", { name: done.menuName });

    toast.success(message, {
      action: {
        label: t("transferViewBranch"),
        onClick: () => {
          setSelectedBranchId(done.branchId);
          setSelectedMenuId("");
        },
      },
    });
  };

  const createStationMutation = useMutation({
    mutationFn: (payload: CreatePreparationStationRequest) =>
      menusApi.createPreparationStation(accessToken!, payload),
    onSuccess: (station) => {
      void queryClient.invalidateQueries({ queryKey: ["menus", "stations"] });
      toast.success(t("stationCreateSuccess", { name: station.name }));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("stationCreateError")));
    },
  });

  const updateStationMutation = useMutation({
    mutationFn: ({
      preparationStationId,
      payload,
    }: {
      preparationStationId: string;
      payload: UpdatePreparationStationRequest;
    }) =>
      menusApi.updatePreparationStation(
        accessToken!,
        preparationStationId,
        payload
      ),
    onSuccess: (station) => {
      void queryClient.invalidateQueries({ queryKey: ["menus", "stations"] });
      void queryClient.invalidateQueries({ queryKey: ["menus", "detail"] });
      toast.success(t("stationUpdateSuccess", { name: station.name }));
    },
  });

  const createMenuMutation = useMutation({
    mutationFn: (payload: CreateMenuRequest) =>
      menusApi.createMenu(accessToken!, payload),
    onSuccess: (menu) => {
      setSelectedMenuId(menu.menuId);
      void invalidateMenus();
      toast.success(t("versionCreateSuccess", { name: menu.name }));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("versionCreateError")));
    },
  });

  const listQueryKey = ["menus", "list", selectedBranchId];

  const duplicateMenuMutation = useMutation({
    mutationFn: ({ menuId, name }: { menuId: string; name: string }) =>
      menusApi.duplicateMenu(accessToken!, menuId, { name }),
    onSuccess: (detail) => {
      queryClient.setQueryData<MenuDetail>(
        ["menus", "detail", detail.menuId],
        detail
      );
      setSelectedMenuId(detail.menuId);
      void queryClient.invalidateQueries({ queryKey: ["menus", "list"] });
      toast.success(t("versionDuplicateSuccess", { name: detail.name }));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("versionDuplicateError")));
    },
  });

  const renameMenuMutation = useMutation({
    mutationFn: ({ menuId, name }: { menuId: string; name: string }) =>
      menusApi.renameMenu(accessToken!, menuId, { name }),
    onSuccess: (renamed) => {
      queryClient.setQueryData<MenuSummary[]>(listQueryKey, (current) =>
        current?.map((menu) => (menu.menuId === renamed.menuId ? renamed : menu))
      );
      queryClient.setQueryData<MenuDetail>(
        ["menus", "detail", renamed.menuId],
        (current) => (current ? { ...current, name: renamed.name } : current)
      );
      toast.success(t("versionRenameSuccess", { name: renamed.name }));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("versionRenameError")));
    },
  });

  const deleteMenuMutation = useMutation({
    mutationFn: (menuId: string) => menusApi.deleteMenu(accessToken!, menuId),
    onSuccess: (_result, menuId) => {
      queryClient.setQueryData<MenuSummary[]>(listQueryKey, (current) =>
        current?.filter((menu) => menu.menuId !== menuId)
      );
      queryClient.removeQueries({
        queryKey: ["menus", "detail", menuId],
      });
      setSelectedMenuId((current) => (current === menuId ? "" : current));
      toast.success(
        t("versionDeleteSuccess", {
          name: menus.find((menu) => menu.menuId === menuId)?.name ?? "",
        })
      );
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("versionDeleteError")));
    },
  });

  const createCategoryMutation = useMutation({
    mutationFn: ({
      menuId,
      payload,
    }: {
      menuId: string;
      payload: CreateMenuCategoryRequest;
    }) => menusApi.createMenuCategory(accessToken!, menuId, payload),
    onSuccess: (category) => {
      void invalidateMenus();
      toast.success(t("categorySuccess", { name: category.name }));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("categoryError")));
    },
  });

  const createItemMutation = useMutation({
    mutationFn: ({
      menuCategoryId,
      payload,
    }: {
      menuCategoryId: string;
      payload: CreateMenuItemRequest;
    }) => menusApi.createMenuItem(accessToken!, menuCategoryId, payload),
    onSuccess: (item) => {
      void invalidateMenus();
      toast.success(t("itemSuccess", { name: item.name }));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("itemError")));
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: ({
      menuCategoryId,
      payload,
    }: {
      menuCategoryId: string;
      payload: UpdateMenuCategoryRequest;
    }) => menusApi.updateMenuCategory(accessToken!, menuCategoryId, payload),
    onSuccess: (category) => {
      void invalidateMenus();
      toast.success(t("categoryUpdateSuccess", { name: category.name }));
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("categoryUpdateError")));
    },
  });

  const updateItemMutation = useMutation({
    mutationFn: ({
      menuItemId,
      payload,
    }: {
      menuItemId: string;
      payload: UpdateMenuItemRequest;
    }) => menusApi.updateMenuItem(accessToken!, menuItemId, payload),
    onSuccess: (item) => {
      void invalidateMenus();
      toast.success(t("itemUpdateSuccess", { name: item.name }));
    },
    onError: (error, { payload }) => {
      if (error instanceof ApiError && error.status === 409) {
        void invalidateMenus();
      }
      const isMoveRejected =
        error instanceof ApiError &&
        error.status === 400 &&
        payload.menuCategoryId !== undefined;
      toast.error(
        apiErrorMessage(
          error,
          t(isMoveRejected ? "itemMoveError" : "itemUpdateError")
        )
      );
    },
  });

  const detailQueryKey = ["menus", "detail", selectedMenuId];
  const reorderMutationKey = ["menus", "reorder"];

  const settleReorder = () =>
    queryClient.isMutating({ mutationKey: reorderMutationKey }) <= 1
      ? queryClient.invalidateQueries({ queryKey: detailQueryKey })
      : undefined;

  const applyOptimisticReorder = async (
    reorder: (detail: MenuDetail) => MenuDetail
  ) => {
    await queryClient.cancelQueries({ queryKey: detailQueryKey });
    const snapshot = queryClient.getQueryData<MenuDetail>(detailQueryKey);
    queryClient.setQueryData<MenuDetail>(detailQueryKey, (current) =>
      current ? reorder(current) : current
    );
    return { snapshot };
  };

  const rollbackReorder = (context?: { snapshot?: MenuDetail }) => {
    if (context?.snapshot) {
      queryClient.setQueryData<MenuDetail>(detailQueryKey, context.snapshot);
    }
  };

  const reorderCategoriesMutation = useMutation({
    mutationKey: reorderMutationKey,
    scope: { id: "menu-reorder" },
    mutationFn: ({
      menuId,
      payload,
    }: {
      menuId: string;
      payload: ReorderMenuCategoriesRequest;
    }) => menusApi.reorderMenuCategories(accessToken!, menuId, payload),
    onMutate: ({ payload }) =>
      applyOptimisticReorder((detail) => {
        const byId = new Map(
          detail.categories.map((category) => [category.menuCategoryId, category])
        );
        const categories = payload.orderedCategoryIds.flatMap((id, sortOrder) => {
          const category = byId.get(id);
          return category ? [{ ...category, sortOrder }] : [];
        });
        return categories.length === detail.categories.length
          ? { ...detail, categories }
          : detail;
      }),
    onError: (error, _variables, context) => {
      rollbackReorder(context);
      toast.error(apiErrorMessage(error, t("categoryReorderError")));
    },
    onSettled: settleReorder,
  });

  const reorderItemsMutation = useMutation({
    mutationKey: reorderMutationKey,
    scope: { id: "menu-reorder" },
    mutationFn: ({
      menuCategoryId,
      payload,
    }: {
      menuCategoryId: string;
      payload: ReorderMenuItemsRequest;
    }) => menusApi.reorderMenuItems(accessToken!, menuCategoryId, payload),
    onMutate: ({ menuCategoryId, payload }) =>
      applyOptimisticReorder((detail) => ({
        ...detail,
        categories: detail.categories.map((category) => {
          if (category.menuCategoryId !== menuCategoryId) {
            return category;
          }
          const byId = new Map(category.items.map((item) => [item.menuItemId, item]));
          const items = payload.orderedItemIds.flatMap((id, sortOrder) => {
            const item = byId.get(id);
            return item ? [{ ...item, sortOrder }] : [];
          });
          return items.length === category.items.length ? { ...category, items } : category;
        }),
      })),
    onError: (error, _variables, context) => {
      rollbackReorder(context);
      toast.error(apiErrorMessage(error, t("itemReorderError")));
    },
    onSettled: settleReorder,
  });

  const uploadItemImageMutation = useMutation({
    mutationFn: ({
      menuItemId,
      file,
    }: {
      menuItemId: string;
      file: File;
    }) => menusApi.uploadMenuItemImage(accessToken!, menuItemId, file),
    onSuccess: () => {
      toast.success(t("itemImageUploaded"));
      void invalidateMenus();
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError && error.status === 413
          ? t("imageTooLargeError")
          : apiErrorMessage(error, t("itemImageUploadError")),
      );
    },
  });

  const removeItemImageMutation = useMutation({
    mutationFn: (menuItemId: string) =>
      menusApi.removeMenuItemImage(accessToken!, menuItemId),
    onSuccess: () => {
      void invalidateMenus();
    },
    onError: (error) => {
      toast.error(apiErrorMessage(error, t("itemImageRemoveError")));
    },
  });

  const upsertCategoryTranslationMutation = useMutation({
    mutationFn: ({
      menuCategoryId,
      locale,
      payload,
    }: {
      menuCategoryId: string;
      locale: string;
      payload: UpsertCategoryTranslationRequest;
    }) =>
      menusApi.upsertMenuCategoryTranslation(
        accessToken!,
        menuCategoryId,
        locale,
        payload
      ),
    onSuccess: () => {
      void invalidateMenus();
    },
    onError: (error) => {
      toast.error(
        apiErrorMessage(error, t("categoryTranslationError"))
      );
    },
  });

  const upsertItemTranslationMutation = useMutation({
    mutationFn: ({
      menuItemId,
      locale,
      payload,
    }: {
      menuItemId: string;
      locale: string;
      payload: UpsertItemTranslationRequest;
    }) =>
      menusApi.upsertMenuItemTranslation(accessToken!, menuItemId, locale, payload),
    onSuccess: () => {
      void invalidateMenus();
    },
    onError: (error) => {
      toast.error(
        apiErrorMessage(error, t("itemTranslationError"))
      );
    },
  });

  const deleteItemTranslationMutation = useMutation({
    mutationFn: ({
      menuItemId,
      locale,
    }: {
      menuItemId: string;
      locale: string;
    }) => menusApi.deleteMenuItemTranslation(accessToken!, menuItemId, locale),
    onSuccess: () => {
      void invalidateMenus();
    },
    onError: (error) => {
      toast.error(
        apiErrorMessage(error, t("itemTranslationError"))
      );
    },
  });

  const deleteCategoryTranslationMutation = useMutation({
    mutationFn: ({
      menuCategoryId,
      locale,
    }: {
      menuCategoryId: string;
      locale: string;
    }) =>
      menusApi.deleteMenuCategoryTranslation(
        accessToken!,
        menuCategoryId,
        locale
      ),
    onSuccess: () => {
      void invalidateMenus();
    },
    onError: (error) => {
      toast.error(
        apiErrorMessage(error, t("categoryTranslationError"))
      );
    },
  });

  const publishMenuMutation = useMutation({
    mutationFn: (menuId: string) => menusApi.publishMenu(accessToken!, menuId),
    onSuccess: (menu) => {
      void invalidateMenus();
      toast.success(t("publishSuccess", { name: menu.name }));
      if (menu.warnings?.length) {
        toast.warning(t("publishWarningsTitle"), {
          description: menu.warnings
            .map((warning) =>
              t("publishWarningItem", {
                option: warning.optionName,
                group: warning.groupName,
              }),
            )
            .join("\n"),
          duration: 15000,
          className: "whitespace-pre-line",
        });
      }
    },
    onError: (error) => {
      const issues = extractPublishIssues(error);
      toast.error(
        issues.length
          ? issues.map((issue) => describePublishIssue(t, issue)).join("\n")
          : apiErrorMessage(error, t("publishError")),
        issues.length
          ? { duration: 15000, className: "whitespace-pre-line" }
          : undefined
      );
    },
  });

  if (!session.isClientReady) {
    return (
      <Card variant="hero">
        <CardContent className="space-y-3 p-6">
          <span className="sr-only">{t("preparing")}</span>
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </CardContent>
      </Card>
    );
  }

  if (!accessToken || !currentUser) {
    return (
      <NoticeCard
        title={t("requireLoginTitle")}
        description={t("requireLoginDescription")}
        actionHref="/admin"
        actionLabel={t("goAdmin")}
      />
    );
  }

  if (currentUser.profileType !== "staff") {
    return (
      <NoticeCard
        title={t("wrongProfileTitle")}
        description={t("wrongProfileDescription")}
        actionHref="/admin"
        actionLabel={t("goAdmin")}
      />
    );
  }

  if (!adminBranches.length) {
    return (
      <NoticeCard
        title={t("noAdminRoleTitle")}
        description={t("noAdminRoleDescription")}
        actionHref="/staff"
        actionLabel={t("goStaff")}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <NotebookPen className="size-4 shrink-0 text-primary" />
          {t("workspaceFlow")}
        </div>

        {adminBranches.length > 1 ? (
          <FieldGroup className="w-full sm:w-72">
            <FieldLabel htmlFor="menu-branch">{t("branchLabel")}</FieldLabel>
            <SelectInput
              id="menu-branch"
              value={selectedBranchId}
              onChange={(event) => {
                setSelectedBranchId(event.target.value);
                setSelectedMenuId("");
              }}
            >
              {adminBranches.map((branch) => (
                <option key={branch.branchId} value={branch.branchId}>
                  {branch.branchName}
                </option>
              ))}
            </SelectInput>
          </FieldGroup>
        ) : (
          <p className="text-sm font-medium text-foreground">
            {adminBranches[0]?.branchName}
          </p>
        )}
      </div>

      {isStationsError ? (
        <InlineError
          title={t("stationsErrorTitle")}
          description={
            apiErrorMessage(stationsError, t("stationsErrorDescription"))
          }
          retryLabel={t("editorRetry")}
          onRetry={() => void refetchStations()}
        />
      ) : null}

      {isMenusError ? (
        <InlineError
          title={t("versionsErrorTitle")}
          description={
            apiErrorMessage(menusError, t("versionsErrorDescription"))
          }
        />
      ) : null}

      <section className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div className="order-2 flex flex-col gap-6 xl:order-none">
          <div className="order-2 space-y-3 xl:order-1">
            <Button
              type="button"
              variant="outline"
              className="min-h-11 xl:hidden"
              aria-expanded={stationsOpen}
              aria-controls="studio-stations"
              onClick={() => setStationsOpen((open) => !open)}
            >
              {stationsOpen
                ? t("stationsHide")
                : t("stationsShow", { count: stations.length })}
            </Button>
            <div
              id="studio-stations"
              className={cn(!stationsOpen && "hidden xl:block")}
            >
              <StationsPanel
                branchId={selectedBranchId}
                stations={stations}
                isLoading={isStationsLoading}
                isError={isStationsError}
                isCreating={createStationMutation.isPending}
                isUpdating={updateStationMutation.isPending}
                onCreate={(payload, options) =>
                  createStationMutation.mutate(payload, options)
                }
                onUpdate={(preparationStationId, payload) =>
                  updateStationMutation.mutateAsync({
                    preparationStationId,
                    payload,
                  })
                }
              />
            </div>
          </div>

          <div data-tour="menu-versions" className="order-1 xl:order-2">
            <MenuVersionsPanel
              branchId={selectedBranchId}
              menus={menus}
              selectedMenuId={selectedMenuId}
              isLoading={isMenusLoading}
              isCreating={createMenuMutation.isPending}
              duplicatingMenuId={
                duplicateMenuMutation.isPending
                  ? duplicateMenuMutation.variables.menuId
                  : null
              }
              renamingMenuId={
                renameMenuMutation.isPending ? renameMenuMutation.variables.menuId : null
              }
              deletingMenuId={
                deleteMenuMutation.isPending ? deleteMenuMutation.variables : null
              }
              onSelect={selectMenu}
              onCreate={(payload, options) =>
                createMenuMutation.mutate(payload, options)
              }
              onDuplicate={(menuId, name, options) =>
                duplicateMenuMutation.mutate({ menuId, name }, options)
              }
              onRename={(menuId, name, options) =>
                renameMenuMutation.mutate({ menuId, name }, options)
              }
              onDelete={(menuId, options) => deleteMenuMutation.mutate(menuId, options)}
              onOpenTransfer={() => setTransferOpen(true)}
            />
          </div>
        </div>

        <div
          ref={editorRef}
          aria-busy={isMenuDetailPlaceholder}
          inert={isMenuDetailPlaceholder}
          className={cn(
            "order-1 scroll-mt-4 space-y-4 transition-opacity xl:order-none",
            isMenuDetailPlaceholder && "pointer-events-none opacity-60"
          )}
        >
          {isMenusLoading ? <Skeleton className="h-[72px] w-full xl:hidden" /> : null}
          {menus.length > 1 ? (
            <FieldGroup className="xl:hidden">
              <FieldLabel htmlFor="menu-version-switch">
                {t("versionSwitchLabel")}
              </FieldLabel>
              <SelectInput
                id="menu-version-switch"
                value={selectedMenuId}
                onChange={(event) => setSelectedMenuId(event.target.value)}
              >
                {menus.map((menu) => (
                  <option key={menu.menuId} value={menu.menuId}>
                    {menu.name} · {t(`menuStatus_${menu.status}`)}
                  </option>
                ))}
              </SelectInput>
            </FieldGroup>
          ) : null}
          <MenuEditorPanel
            branchId={selectedBranchId}
            accessToken={accessToken!}
            menu={menuDetail ?? null}
            stations={stations}
            stationsFailed={isStationsError}
            isLoading={isMenusLoading || (isMenuDetailLoading && Boolean(selectedMenuId))}
            isError={isMenuDetailError && Boolean(selectedMenuId)}
            onRetry={() => void refetchMenuDetail()}
            isAddingCategory={createCategoryMutation.isPending}
            isAddingItem={createItemMutation.isPending}
            isUpdatingCategory={updateCategoryMutation.isPending}
            isUpdatingItem={updateItemMutation.isPending}
            isUploadingItemImage={uploadItemImageMutation.isPending}
            isRemovingItemImage={removeItemImageMutation.isPending}
            isUpsertingCategoryTranslation={upsertCategoryTranslationMutation.isPending}
            isUpsertingItemTranslation={upsertItemTranslationMutation.isPending}
            isPublishing={publishMenuMutation.isPending}
            isDuplicating={duplicateMenuMutation.isPending}
            publishedMenu={
              menus.find(
                (m) => m.status === "PUBLISHED" && m.menuId !== menuDetail?.menuId,
              ) ?? null
            }
            onDuplicate={(menuId, name) =>
              duplicateMenuMutation.mutateAsync({ menuId, name })
            }
            onAddCategory={(menuId, payload, options) =>
              createCategoryMutation.mutate({ menuId, payload }, options)
            }
            onAddItem={(menuCategoryId, payload, options) =>
              createItemMutation.mutate({ menuCategoryId, payload }, options)
            }
            onUpdateCategory={(menuCategoryId, payload, options) =>
              updateCategoryMutation.mutate({ menuCategoryId, payload }, options)
            }
            onUpdateItem={(menuItemId, payload, options) =>
              updateItemMutation.mutate({ menuItemId, payload }, options)
            }
            onReorderCategories={(menuId, orderedCategoryIds) =>
              reorderCategoriesMutation.mutate({
                menuId,
                payload: { orderedCategoryIds },
              })
            }
            onReorderItems={(menuCategoryId, orderedItemIds) =>
              reorderItemsMutation.mutate({
                menuCategoryId,
                payload: { orderedItemIds },
              })
            }
            onUploadItemImage={(menuItemId, file) =>
              uploadItemImageMutation.mutate({ menuItemId, file })
            }
            onRemoveItemImage={(menuItemId) =>
              removeItemImageMutation.mutateAsync(menuItemId)
            }
            onUpsertCategoryTranslation={(menuCategoryId, locale, payload, options) =>
              upsertCategoryTranslationMutation.mutate(
                {
                  menuCategoryId,
                  locale,
                  payload,
                },
                options
              )
            }
            onUpsertItemTranslation={(menuItemId, locale, payload) =>
              upsertItemTranslationMutation.mutate({ menuItemId, locale, payload })
            }
            onDeleteItemTranslation={(menuItemId, locale) =>
              deleteItemTranslationMutation.mutate({ menuItemId, locale })
            }
            onDeleteCategoryTranslation={(menuCategoryId, locale, options) =>
              deleteCategoryTranslationMutation.mutate(
                { menuCategoryId, locale },
                options
              )
            }
            onPublish={(menuId) => publishMenuMutation.mutateAsync(menuId)}
          />
        </div>
      </section>

      {transferOpen && accessToken ? (
        <MenuTransferDialog
          accessToken={accessToken}
          menus={menus}
          selectedMenuId={selectedMenuId}
          branchId={selectedBranchId}
          branches={transferBranches}
          onClose={() => setTransferOpen(false)}
          onDone={handleTransferDone}
          onUncertain={() => void invalidateMenus()}
        />
      ) : null}
    </div>
  );
}
