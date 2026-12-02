"use client";

import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { NotebookPen } from "lucide-react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useAdminSession } from "@/features/admin-session/model/use-admin-session";
import { menusApi } from "@/shared/api/menus-api";
import type { AuthenticatedProfile } from "@/shared/types/auth";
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
  UpsertCategoryTranslationRequest,
  UpsertItemTranslationRequest,
} from "@/shared/types/menu";
import { FieldGroup, FieldHint, FieldLabel, SelectInput } from "@/shared/ui/form-controls";
import { MenuEditorPanel } from "./menu-editor-panel";
import { MenuVersionsPanel } from "./menu-versions-panel";
import { StationsPanel } from "./stations-panel";
import { InlineError, NoticeCard, getErrorMessage } from "./studio-primitives";

interface AdminBranch {
  branchId: string;
  branchName: string;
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
    });
  }

  return Array.from(branchMap.values()).sort((left, right) =>
    left.branchName.localeCompare(right.branchName)
  );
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

  const [rawSelectedBranchId, setSelectedBranchId] = useState("");
  const selectedBranchId = adminBranches.some(
    (branch) => branch.branchId === rawSelectedBranchId
  )
    ? rawSelectedBranchId
    : adminBranches[0]?.branchId ?? "";

  const [rawSelectedMenuId, setSelectedMenuId] = useState("");
  const [stationsOpen, setStationsOpen] = useState(false);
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
    queryKey: ["menus", "stations", accessToken, selectedBranchId],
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
    queryKey: ["menus", "list", accessToken, selectedBranchId],
    enabled: canQuery,
    retry: false,
    queryFn: () => menusApi.listMenus(accessToken!, selectedBranchId),
  });

  const stations = useMemo(() => stationsData ?? [], [stationsData]);
  const menus = useMemo(() => menusData ?? [], [menusData]);

  const selectedMenuId =
    rawSelectedMenuId ||
    menus.find((menu) => menu.status === "DRAFT")?.menuId ||
    menus[0]?.menuId ||
    "";

  const {
    data: menuDetail,
    isLoading: isMenuDetailLoading,
    isError: isMenuDetailError,
    refetch: refetchMenuDetail,
  } = useQuery({
    queryKey: ["menus", "detail", accessToken, selectedMenuId],
    enabled: canQuery && Boolean(selectedMenuId),
    retry: false,
    queryFn: () => menusApi.getMenuDetail(accessToken!, selectedMenuId),
  });

  const invalidateMenus = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["menus", "list"] }),
      queryClient.invalidateQueries({ queryKey: ["menus", "detail"] }),
    ]);

  const createStationMutation = useMutation({
    mutationFn: (payload: CreatePreparationStationRequest) =>
      menusApi.createPreparationStation(accessToken!, payload),
    onSuccess: (station) => {
      void queryClient.invalidateQueries({ queryKey: ["menus", "stations"] });
      toast.success(t("stationCreateSuccess", { name: station.name }));
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, t("stationCreateError")));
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
      toast.error(getErrorMessage(error, t("versionCreateError")));
    },
  });

  const listQueryKey = ["menus", "list", accessToken, selectedBranchId];

  const duplicateMenuMutation = useMutation({
    mutationFn: ({ menuId, name }: { menuId: string; name: string }) =>
      menusApi.duplicateMenu(accessToken!, menuId, { name }),
    onSuccess: (detail) => {
      queryClient.setQueryData<MenuDetail>(
        ["menus", "detail", accessToken, detail.menuId],
        detail
      );
      setSelectedMenuId(detail.menuId);
      void queryClient.invalidateQueries({ queryKey: ["menus", "list"] });
      toast.success(t("versionDuplicateSuccess", { name: detail.name }));
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, t("versionDuplicateError")));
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
        ["menus", "detail", accessToken, renamed.menuId],
        (current) => (current ? { ...current, name: renamed.name } : current)
      );
      toast.success(t("versionRenameSuccess", { name: renamed.name }));
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, t("versionRenameError")));
    },
  });

  const deleteMenuMutation = useMutation({
    mutationFn: (menuId: string) => menusApi.deleteMenu(accessToken!, menuId),
    onSuccess: (_result, menuId) => {
      queryClient.setQueryData<MenuSummary[]>(listQueryKey, (current) =>
        current?.filter((menu) => menu.menuId !== menuId)
      );
      queryClient.removeQueries({
        queryKey: ["menus", "detail", accessToken, menuId],
      });
      setSelectedMenuId((current) => (current === menuId ? "" : current));
      toast.success(
        t("versionDeleteSuccess", {
          name: menus.find((menu) => menu.menuId === menuId)?.name ?? "",
        })
      );
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, t("versionDeleteError")));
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
      toast.error(getErrorMessage(error, t("categoryError")));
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
      toast.error(getErrorMessage(error, t("itemError")));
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
      toast.error(getErrorMessage(error, t("categoryUpdateError")));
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
    onError: (error) => {
      toast.error(getErrorMessage(error, t("itemUpdateError")));
    },
  });

  const reorderCategoriesMutation = useMutation({
    mutationFn: ({
      menuId,
      payload,
    }: {
      menuId: string;
      payload: ReorderMenuCategoriesRequest;
    }) => menusApi.reorderMenuCategories(accessToken!, menuId, payload),
    onSuccess: () => {
      void invalidateMenus();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, t("categoryReorderError")));
    },
  });

  const reorderItemsMutation = useMutation({
    mutationFn: ({
      menuCategoryId,
      payload,
    }: {
      menuCategoryId: string;
      payload: ReorderMenuItemsRequest;
    }) => menusApi.reorderMenuItems(accessToken!, menuCategoryId, payload),
    onSuccess: () => {
      void invalidateMenus();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, t("itemReorderError")));
    },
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
      void invalidateMenus();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, t("itemImageUploadError")));
    },
  });

  const removeItemImageMutation = useMutation({
    mutationFn: (menuItemId: string) =>
      menusApi.removeMenuItemImage(accessToken!, menuItemId),
    onSuccess: () => {
      void invalidateMenus();
    },
    onError: (error) => {
      toast.error(getErrorMessage(error, t("itemImageRemoveError")));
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
        getErrorMessage(error, t("categoryTranslationError"))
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
        getErrorMessage(error, t("itemTranslationError"))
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
      toast.error(getErrorMessage(error, t("publishError")));
    },
  });

  if (!session.isClientReady) {
    return (
      <Card className="rounded-[1.75rem] border-border/70 bg-card/82 shadow-lg shadow-primary/8">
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
      <Card className="rounded-[1.9rem] border border-border/70 bg-card/86 shadow-xl shadow-primary/10 backdrop-blur">
        <CardContent className="grid gap-6 p-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(260px,0.85fr)]">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-primary text-primary-foreground">
                {t("workspaceBadge")}
              </Badge>
              <Badge variant="outline">
                {currentUser.firstName} {currentUser.lastName}
              </Badge>
            </div>

            <div>
              <h2 className="font-heading text-3xl font-semibold tracking-tight">
                {t("workspaceTitle")}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-muted-foreground">
                {t("workspaceDescription")}
              </p>
            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <NotebookPen className="size-4 text-primary" />
              {t("workspaceFlow")}
            </div>
          </div>

          <FieldGroup className="self-center">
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
            <FieldHint>{t("branchHint")}</FieldHint>
          </FieldGroup>
        </CardContent>
      </Card>

      {isStationsError ? (
        <InlineError
          title={t("stationsErrorTitle")}
          description={getErrorMessage(stationsError, t("stationsErrorDescription"))}
          retryLabel={t("editorRetry")}
          onRetry={() => void refetchStations()}
        />
      ) : null}

      {isMenusError ? (
        <InlineError
          title={t("versionsErrorTitle")}
          description={getErrorMessage(menusError, t("versionsErrorDescription"))}
        />
      ) : null}

      <section className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <div className="order-2 flex flex-col gap-6 xl:order-none">
          <div className="order-2 space-y-3 xl:order-1">
            <Button
              type="button"
              variant="outline"
              className="min-h-11 rounded-full xl:hidden"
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
                onCreate={(payload, options) =>
                  createStationMutation.mutate(payload, options)
                }
              />
            </div>
          </div>

          <div className="order-1 xl:order-2">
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
            />
          </div>
        </div>

        <div ref={editorRef} className="order-1 scroll-mt-4 space-y-4 xl:order-none">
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
            isLoading={isMenuDetailLoading && Boolean(selectedMenuId)}
            isError={isMenuDetailError && Boolean(selectedMenuId)}
            onRetry={() => void refetchMenuDetail()}
            isAddingCategory={createCategoryMutation.isPending}
            isAddingItem={createItemMutation.isPending}
            isUpdatingCategory={updateCategoryMutation.isPending}
            isUpdatingItem={updateItemMutation.isPending}
            isReorderingCategories={reorderCategoriesMutation.isPending}
            isReorderingItems={reorderItemsMutation.isPending}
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
            onPublish={(menuId) => publishMenuMutation.mutateAsync(menuId)}
          />
        </div>
      </section>
    </div>
  );
}
