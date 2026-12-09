"use client";

import { useRef, useState, type ReactNode } from "react";
import { CategoryHeading } from "@/shared/ui/category-heading";
import { useQuery } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { SafeImage } from "@/shared/ui/safe-image";
import { toast } from "sonner";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ChevronDown,
  CornerDownRight,
  Copy,
  Eye,
  GripVertical,
  Image as ImageIcon,
  LayoutList,
  PackagePlus,
  Pencil,
  Trash2,
  Clock,
  Rocket,
  UtensilsCrossed,
  EyeOff,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { formatAvailabilitySummary } from "@/shared/lib/availability-format";
import { CategoryAvailabilityDialog } from "./category-availability-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/shared/lib/format";
import { validateImageFile } from "@/shared/lib/image-upload";
import {
  resizeImageForUpload,
  UPLOAD_IMAGE_MAX_BYTES,
} from "@/shared/lib/resize-image";
import {
  buildCategoryTree,
  flattenCategoryTree,
  hasPublishableContent as menuHasPublishableContent,
  listParentOptions,
  reorderSiblings,
  type CategoryNode,
  type ParentOption,
} from "@/shared/lib/menu-tree";
import type {
  CreateMenuCategoryRequest,
  CreatedMenuItem,
  CreateMenuItemRequest,
  MenuCategoryDetail,
  MenuCategoryStatus,
  MenuDetail,
  MenuItemDetail,
  MenuItemType,
  MenuSummary,
  PreparationStation,
  UpdateMenuCategoryRequest,
  UpdateMenuItemRequest,
  UpsertCategoryTranslationRequest,
  UpsertItemTranslationRequest,
} from "@/shared/types/menu";
import {
  CheckboxRow,
  FieldGroup,
  FieldHint,
  FieldLabel,
  SelectInput,
  TextInput,
} from "@/shared/ui/form-controls";
import { ConfirmDialog, useConfirm } from "@/shared/ui/confirm-dialog";
import { MenuView } from "./lazy-dialogs";
import { useMenuAvailability } from "@/features/menu-availability/model/use-menu-availability";
import { AvailabilitySwitch } from "@/features/menu-availability/ui/availability-switch";
import {
  EmptyHint,
  FieldError,
  InlineError,
  priceRules,
  textRules,
} from "./studio-primitives";
import { OptionAvailabilityDialog } from "./option-availability-dialog";
import { PublishIssueList } from "./publish-check-panel";
import { menusApi } from "@/shared/api/menus-api";
import { MAX_PRICE_DIGITS } from "./menu-validation";
import { NameDialog } from "./menu-versions-panel";
import { ModifierGroupsEditor } from "./lazy-dialogs";
import { useMenuDeletes } from "./use-menu-deletes";
import { EmptyState } from "@/shared/ui/empty-state";

const CATEGORY_NAME_MAX_LENGTH = 100;
const ITEM_NAME_MAX_LENGTH = 120;
const ITEM_DESCRIPTION_MAX_LENGTH = 1000;
const COLLAPSE_CATEGORIES_THRESHOLD = 5;
import { DietaryTagPicker } from "./dietary-tag-picker";
import { DietaryTagBadges } from "@/shared/ui/dietary-tag-badges";
import { sameTags, type DietaryTag } from "@/shared/lib/dietary-tags";
import { useViewAsLock } from "@/shared/lib/use-view-as-lock";

const ITEM_TYPES: MenuItemType[] = [
  "FOOD",
  "DRINK",
  "DESSERT",
  "PACKAGED",
  "SERVICE",
];

type CategoryFormValues = {
  name: string;
  parentId: string;
};

type ItemFormValues = {
  name: string;
  description: string;
  price: string;
  itemType: MenuItemType;
  preparationStationId: string;
  isAvailable: boolean;
};

const CATEGORY_STATUSES: MenuCategoryStatus[] = [
  "ACTIVE",
  "HIDDEN",
  "ARCHIVED",
];

type MutationCallbacks = { onSuccess?: () => void };
type AddItemCallbacks = { onSuccess?: (item: CreatedMenuItem) => void };

type MenuEditorPanelProps = {
  branchId: string;
  accessToken: string;
  menu: MenuDetail | null;
  publishedMenu: MenuSummary | null;
  stations: PreparationStation[];
  stationsFailed: boolean;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  isAddingCategory: boolean;
  isAddingItem: boolean;
  isUpdatingCategory: boolean;
  isUpdatingItem: boolean;
  isUploadingItemImage: boolean;
  isRemovingItemImage: boolean;
  isUpsertingCategoryTranslation: boolean;
  isUpsertingItemTranslation: boolean;
  isPublishing: boolean;
  isDuplicating: boolean;
  onDuplicate: (menuId: string, name: string) => Promise<unknown>;
  onAddCategory: (
    menuId: string,
    payload: CreateMenuCategoryRequest,
    options?: MutationCallbacks,
  ) => void;
  onAddItem: (
    menuCategoryId: string,
    payload: CreateMenuItemRequest,
    options?: AddItemCallbacks,
  ) => void;
  onUpdateCategory: (
    menuCategoryId: string,
    payload: UpdateMenuCategoryRequest,
    options?: MutationCallbacks,
  ) => void;
  onUpdateItem: (
    menuItemId: string,
    payload: UpdateMenuItemRequest,
    options?: MutationCallbacks,
  ) => void;
  onReorderCategories: (menuId: string, orderedCategoryIds: string[]) => void;
  onReorderItems: (menuCategoryId: string, orderedItemIds: string[]) => void;
  onUploadItemImage: (menuItemId: string, file: File) => void;
  onRemoveItemImage: (menuItemId: string) => Promise<unknown>;
  onUpsertCategoryTranslation: (
    menuCategoryId: string,
    locale: string,
    payload: UpsertCategoryTranslationRequest,
    options?: MutationCallbacks,
  ) => void;
  onUpsertItemTranslation: (
    menuItemId: string,
    locale: string,
    payload: UpsertItemTranslationRequest,
  ) => void;
  onDeleteItemTranslation: (menuItemId: string, locale: string) => void;
  onDeleteCategoryTranslation: (
    menuCategoryId: string,
    locale: string,
    options?: MutationCallbacks,
  ) => void;
  onPublish: (menuId: string) => Promise<unknown>;
};

function useDndAccessibility() {
  const t = useTranslations("MenuStudio");

  return {
    screenReaderInstructions: { draggable: t("dndInstructions") },
    announcements: {
      onDragStart: () => t("dndPickedUp"),
      onDragOver: () => t("dndMoved"),
      onDragEnd: () => t("dndDropped"),
      onDragCancel: () => t("dndCancelled"),
    },
  };
}

export function MenuEditorPanel({
  branchId,
  accessToken,
  menu,
  publishedMenu,
  stations,
  stationsFailed,
  isLoading,
  isError,
  onRetry,
  isAddingCategory,
  isAddingItem,
  isUpdatingCategory,
  isUpdatingItem,
  isUploadingItemImage,
  isRemovingItemImage,
  isUpsertingCategoryTranslation,
  isUpsertingItemTranslation,
  isPublishing,
  isDuplicating,
  onDuplicate,
  onAddCategory,
  onAddItem,
  onUpdateCategory,
  onUpdateItem,
  onReorderCategories,
  onReorderItems,
  onUploadItemImage,
  onRemoveItemImage,
  onUpsertCategoryTranslation,
  onUpsertItemTranslation,
  onDeleteItemTranslation,
  onDeleteCategoryTranslation,
  onPublish,
}: MenuEditorPanelProps) {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("MenuStudio");
  const tPublish = useTranslations("ConfirmActions.menu.menu-publish");
  const availability = useMenuAvailability(accessToken);
  const publishCheckMenuId = menu?.menuId;
  const [pending, setPending] = useState<"publish" | "duplicate" | null>(null);
  const [isPreviewOpen, setPreviewOpen] = useState(false);
  const dndAccessibility = useDndAccessibility();
  const [draggingLevel, setDraggingLevel] = useState<string | null | undefined>(
    undefined,
  );
  const categorySensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );
  const targetLocale = menu?.defaultLanguage === "en" ? "es" : "en";

  const publishCheckQuery = useQuery({
    queryKey: ["menus", "publish-check", publishCheckMenuId],
    enabled: pending === "publish" && Boolean(publishCheckMenuId),
    gcTime: 0,
    staleTime: 0,
    retry: false,
    queryFn: () => menusApi.getPublishCheck(accessToken, publishCheckMenuId!),
  });
  const publishCheck = publishCheckQuery.isFetching
    ? null
    : (publishCheckQuery.data ?? null);
  const publishErrors = publishCheck?.errors ?? [];
  const publishWarnings = publishCheck?.warnings ?? [];

  const categoryForm = useForm<CategoryFormValues>({
    defaultValues: { name: "", parentId: "" },
  });

  const isDraft = menu?.status === "DRAFT";
  const activeStations = stations.filter(
    (station) => station.status === "ACTIVE",
  );
  const hasPublishableContent = Boolean(
    menu && menuHasPublishableContent(menu.categories),
  );
  const categoryTree = menu ? buildCategoryTree(menu.categories) : [];
  const moveTargets: ParentOption[] = flattenCategoryTree(categoryTree)
    .filter((node) => node.status !== "ARCHIVED")
    .map((node) => ({
      id: node.menuCategoryId,
      name: node.name,
      depth: node.depth + 1,
    }));
  const createParentOptions = menu
    ? listParentOptions(menu.categories, null)
    : [];

  const handleSiblingDragEnd = (parentId: string | null) => (event: DragEndEvent) => {
    const { active, over } = event;

    if (!menu || !over || active.id === over.id) {
      return;
    }

    const ordered = reorderSiblings(
      menu.categories,
      parentId,
      String(active.id),
      String(over.id),
    );

    if (ordered) {
      onReorderCategories(menu.menuId, ordered);
    }
  };

  const renderCategoryTree = (
    nodes: CategoryNode<MenuCategoryDetail>[],
    parentId: string | null,
    depth: number,
  ): ReactNode => (
    <DndContext
      sensors={categorySensors}
      accessibility={dndAccessibility}
      collisionDetection={closestCenter}
      onDragStart={() => setDraggingLevel(parentId)}
      onDragCancel={() => setDraggingLevel(undefined)}
      onDragEnd={(event) => {
        setDraggingLevel(undefined);
        handleSiblingDragEnd(parentId)(event);
      }}
    >
      <SortableContext
        items={nodes.map((category) => category.menuCategoryId)}
        strategy={verticalListSortingStrategy}
      >
        <div className={depth === 0 ? "space-y-5" : "space-y-4"}>
          {nodes.map((category) => (
            <CategorySection
              key={category.menuCategoryId}
              branchId={branchId}
              accessToken={accessToken}
              category={category}
              depth={depth}
              defaultCollapsed={
                (menu?.categories.length ?? 0) > COLLAPSE_CATEGORIES_THRESHOLD
              }
              forceCollapsed={
                draggingLevel !== undefined && draggingLevel === parentId
              }
              parentOptions={
                menu ? listParentOptions(menu.categories, category.menuCategoryId) : []
              }
              moveTargets={moveTargets}
              canEdit={isDraft}
              canSchedule={Boolean(menu) && menu?.status !== "ARCHIVED"}
              availability={menu?.status === "PUBLISHED" ? availability : null}
              stations={activeStations}
              stationsFailed={stationsFailed}
              allStations={stations}
              isAddingItem={isAddingItem}
              isUpdatingCategory={isUpdatingCategory}
              isUpdatingItem={isUpdatingItem}
              isUploadingItemImage={isUploadingItemImage}
              isRemovingItemImage={isRemovingItemImage}
              isUpsertingCategoryTranslation={isUpsertingCategoryTranslation}
              isUpsertingItemTranslation={isUpsertingItemTranslation}
              targetLocale={targetLocale}
              onAddItem={onAddItem}
              onUpdateCategory={onUpdateCategory}
              onUpdateItem={onUpdateItem}
              onReorderItems={onReorderItems}
              onUploadItemImage={onUploadItemImage}
              onRemoveItemImage={onRemoveItemImage}
              onUpsertCategoryTranslation={onUpsertCategoryTranslation}
              onUpsertItemTranslation={onUpsertItemTranslation}
              onDeleteItemTranslation={onDeleteItemTranslation}
              onDeleteCategoryTranslation={onDeleteCategoryTranslation}
            >
              {category.children.length
                ? renderCategoryTree(category.children, category.menuCategoryId, depth + 1)
                : null}
            </CategorySection>
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );

  if (isLoading) {
    return (
      <Card variant="hero">
        <CardContent className="space-y-5 p-6">
          <span className="sr-only">{t("editorLoading")}</span>
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-32 w-full rounded-3xl" />
          <Skeleton className="h-32 w-full rounded-3xl" />
        </CardContent>
      </Card>
    );
  }

  if (isError) {
    return (
      <InlineError
        title={t("editorErrorTitle")}
        description={t("editorErrorDescription")}
        retryLabel={t("editorRetry")}
        onRetry={onRetry}
      />
    );
  }

  if (!menu) {
    return (
      <Card variant="hero">
        <CardContent className="p-6">
          <EmptyHint>{t("editorEmpty")}</EmptyHint>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card variant="hero">
      {pending === "publish" && publishErrors.length ? (
        <Dialog open onOpenChange={(o) => !o && setPending(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{t("publishBlockedTitle")}</DialogTitle>
              <DialogDescription>
                {t("publishBlockedDescription")}
              </DialogDescription>
            </DialogHeader>
            <PublishIssueList
              errors={publishErrors}
              warnings={publishWarnings}
            />
            <DialogFooter>
              <Button
                type="button"
                size="lg"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={() => setPending(null)}
              >
                {t("publishBlockedClose")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : (
        <ConfirmDialog
          open={pending === "publish"}
          onOpenChange={(o) => !o && setPending(null)}
          title={tPublish("title")}
          description={tPublish("description")}
          impact={
            <div className="space-y-3">
              <p>
                {tPublish(publishedMenu ? "impactWithPublished" : "impact", {
                  name: menu.name,
                  categories: menu.categories.length,
                  items: menu.categories.reduce((n, c) => n + c.items.length, 0),
                  published: publishedMenu?.name ?? "",
                  version: publishedMenu?.version ?? 0,
                })}
              </p>
              {publishWarnings.length ? (
                <PublishIssueList errors={[]} warnings={publishWarnings} />
              ) : null}
            </div>
          }
          confirmLabel={tPublish("confirm")}
          isPending={isPublishing || publishCheckQuery.isFetching}
          onConfirm={() =>
            onPublish(menu.menuId).then(
              () => setPending(null),
              () => undefined,
            )
          }
        />
      )}
      {pending === "duplicate" ? (
        <NameDialog
          kind="duplicate"
          menu={menu}
          isPending={isDuplicating}
          onClose={() => setPending(null)}
          onSubmit={(name) => {
            void onDuplicate(menu.menuId, name).then(
              () => setPending(null),
              () => undefined,
            );
          }}
        />
      ) : null}
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-primary">
              <LayoutList className="size-4" />
              <p className="text-xs font-semibold uppercase tracking-[0.22em]">
                {t("editorEyebrow")}
              </p>
            </div>
            <CardTitle className="mt-2 text-2xl">{menu.name}</CardTitle>
            <CardDescription className="mt-1 leading-7">
              {isDraft
                ? t("editorDraftDescription")
                : t("editorReadonlyDescription")}
            </CardDescription>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setPreviewOpen(true)}
              >
                <Eye className="size-4" />
                {t("previewOpen")}
              </Button>
              {isDraft ? (
                <Button
                  type="button"
                  size="lg"
                  disabled={!hasPublishableContent || isPublishing}
                  onClick={() => setPending("publish")}
                >
                  {isPublishing ? <Spinner /> : <Rocket className="size-4" />}
                  {isPublishing ? t("publishSubmitting") : t("publishSubmit")}
                </Button>
              ) : null}
            </div>
            {isDraft && !hasPublishableContent ? (
              <p className="max-w-52 text-right text-xs leading-5 text-muted-foreground">
                {t("publishBlockedHint")}
              </p>
            ) : null}
          </div>
        </div>

        {!isDraft ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-primary/25 bg-primary/7 p-4">
            <p className="min-w-0 flex-1 text-sm font-medium leading-6">
              {t(`editorReadonlyBanner_${menu.status}`)}
            </p>
            <Button
              type="button"
              size="lg"
              disabled={isDuplicating}
              onClick={() => setPending("duplicate")}
            >
              {isDuplicating ? <Spinner /> : <Copy className="size-4" />}
              {isDuplicating ? t("editorDuplicating") : t("editorDuplicateAndEdit")}
            </Button>
          </div>
        ) : null}
      </CardHeader>

      <CardContent className="space-y-6">
        {menu.categories.length ? (
          renderCategoryTree(categoryTree, null, 0)
        ) : (
          <EmptyHint>{t("categoriesEmpty")}</EmptyHint>
        )}

        {isDraft ? (
          <form
            noValidate
            data-tour="menu-category-form"
            onSubmit={categoryForm.handleSubmit((values) => {
              onAddCategory(
                menu.menuId,
                {
                  name: values.name.trim(),
                  sortOrder: menu.categories.length,
                  parentId: values.parentId || undefined,
                },
                {
                  onSuccess: () =>
                    categoryForm.reset({ name: "", parentId: "" }),
                },
              );
            })}
            className="flex flex-wrap items-end gap-4 rounded-3xl border border-border/70 bg-background/50 p-4"
          >
            <FieldGroup className="min-w-56 flex-1">
              <FieldLabel htmlFor="category-name">
                {t("categoryNameLabel")}
              </FieldLabel>
              <TextInput
                id="category-name"
                placeholder={t("categoryNamePlaceholder")}
                disabled={isAddingCategory}
                maxLength={CATEGORY_NAME_MAX_LENGTH}
                aria-invalid={Boolean(categoryForm.formState.errors.name)}
                aria-describedby={
                  categoryForm.formState.errors.name
                    ? "category-name-error"
                    : undefined
                }
                {...categoryForm.register(
                  "name",
                  textRules(
                    t("fieldRequired"),
                    t("fieldMaxLength", { max: CATEGORY_NAME_MAX_LENGTH }),
                    CATEGORY_NAME_MAX_LENGTH,
                  ),
                )}
              />
              <FieldError
                id="category-name-error"
                message={categoryForm.formState.errors.name?.message}
              />
            </FieldGroup>

            {createParentOptions.length ? (
              <FieldGroup className="min-w-48">
                <FieldLabel htmlFor="category-parent">
                  {t("categoryParentLabel")}
                </FieldLabel>
                <SelectInput
                  id="category-parent"
                  disabled={isAddingCategory}
                  {...categoryForm.register("parentId")}
                >
                  <option value="">{t("categoryParentNone")}</option>
                  {createParentOptions.map((option) => (
                    <ParentOptionItem key={option.id} option={option} />
                  ))}
                </SelectInput>
              </FieldGroup>
            ) : null}

            <Button
              type="submit"
              title={viewAsLock.title}
              disabled={isAddingCategory || viewAsLock.locked}
            >
              {isAddingCategory ? (
                <>
                  <Spinner />
                  {t("categorySubmitting")}
                </>
              ) : (
                t("categorySubmit")
              )}
            </Button>
          </form>
        ) : null}
      </CardContent>

      <Dialog open={isPreviewOpen} onOpenChange={setPreviewOpen}>
        <DialogContent className="max-w-md gap-0 overflow-y-auto p-0 sm:max-h-[85vh]">
          <DialogHeader className="border-b border-border/60 p-5 pb-4">
            <DialogTitle>{t("previewTitle")}</DialogTitle>
          </DialogHeader>
          <MenuView menu={menu} readOnly />
        </DialogContent>
      </Dialog>
    </Card>
  );
}

type CategoryEditFormValues = {
  name: string;
  status: MenuCategoryStatus;
  translatedName: string;
  parentId: string;
};

function ParentOptionItem({ option }: { option: ParentOption }) {
  return (
    <option value={option.id}>
      {"- ".repeat(option.depth - 1) + option.name}
    </option>
  );
}

const HEADING_CLASSES = ["text-xl", "text-lg", "text-base"] as const;

type CategorySectionProps = {
  branchId: string;
  accessToken: string;
  category: CategoryNode<MenuCategoryDetail>;
  depth: number;
  defaultCollapsed: boolean;
  forceCollapsed: boolean;
  parentOptions: ParentOption[];
  moveTargets: ParentOption[];
  children?: ReactNode;
  canEdit: boolean;
  canSchedule: boolean;
  availability: ReturnType<typeof useMenuAvailability> | null;
  stations: PreparationStation[];
  stationsFailed: boolean;
  allStations: PreparationStation[];
  isAddingItem: boolean;
  isUpdatingCategory: boolean;
  isUpdatingItem: boolean;
  isUploadingItemImage: boolean;
  isRemovingItemImage: boolean;
  isUpsertingCategoryTranslation: boolean;
  isUpsertingItemTranslation: boolean;
  targetLocale: string;
  onAddItem: (
    menuCategoryId: string,
    payload: CreateMenuItemRequest,
    options?: AddItemCallbacks,
  ) => void;
  onUpdateCategory: (
    menuCategoryId: string,
    payload: UpdateMenuCategoryRequest,
    options?: MutationCallbacks,
  ) => void;
  onUpdateItem: (
    menuItemId: string,
    payload: UpdateMenuItemRequest,
    options?: MutationCallbacks,
  ) => void;
  onReorderItems: (menuCategoryId: string, orderedItemIds: string[]) => void;
  onUploadItemImage: (menuItemId: string, file: File) => void;
  onRemoveItemImage: (menuItemId: string) => Promise<unknown>;
  onUpsertCategoryTranslation: (
    menuCategoryId: string,
    locale: string,
    payload: UpsertCategoryTranslationRequest,
    options?: MutationCallbacks,
  ) => void;
  onUpsertItemTranslation: (
    menuItemId: string,
    locale: string,
    payload: UpsertItemTranslationRequest,
  ) => void;
  onDeleteItemTranslation: (menuItemId: string, locale: string) => void;
  onDeleteCategoryTranslation: (
    menuCategoryId: string,
    locale: string,
    options?: MutationCallbacks,
  ) => void;
};

function CategorySection({
  branchId,
  accessToken,
  category,
  depth,
  defaultCollapsed,
  forceCollapsed,
  parentOptions,
  moveTargets,
  children,
  canEdit,
  canSchedule,
  availability,
  stations,
  stationsFailed,
  allStations,
  isAddingItem,
  isUpdatingCategory,
  isUpdatingItem,
  isUploadingItemImage,
  isRemovingItemImage,
  isUpsertingCategoryTranslation,
  isUpsertingItemTranslation,
  targetLocale,
  onAddItem,
  onUpdateCategory,
  onUpdateItem,
  onReorderItems,
  onUploadItemImage,
  onRemoveItemImage,
  onUpsertCategoryTranslation,
  onUpsertItemTranslation,
  onDeleteItemTranslation,
  onDeleteCategoryTranslation,
}: CategorySectionProps) {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("MenuStudio");
  const locale = useLocale();
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [isFormOpen, setFormOpen] = useState(false);
  const [isEditingCategory, setEditingCategory] = useState(false);
  const [isCollapsedByUser, setCollapsedByUser] = useState(defaultCollapsed);
  const isCollapsed = isCollapsedByUser || forceCollapsed;
  const [editingItem, setEditingItem] = useState<MenuItemDetail | null>(null);
  const deletes = useMenuDeletes(accessToken);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: category.menuCategoryId,
    disabled: !canEdit,
  });

  const dndAccessibility = useDndAccessibility();
  const itemSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const handleItemDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (!over || active.id === over.id) {
      return;
    }

    const oldIndex = category.items.findIndex(
      (item) => item.menuItemId === active.id,
    );
    const newIndex = category.items.findIndex(
      (item) => item.menuItemId === over.id,
    );

    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    const reordered = arrayMove(category.items, oldIndex, newIndex);
    onReorderItems(
      category.menuCategoryId,
      reordered.map((item) => item.menuItemId),
    );
  };

  const itemForm = useForm<ItemFormValues>({
    defaultValues: {
      name: "",
      description: "",
      price: "",
      itemType: "FOOD",
      preparationStationId: stations[0]?.preparationStationId ?? "",
      isAvailable: true,
    },
  });

  const existingCategoryTranslation = category.translations.find(
    (translation) => translation.locale === targetLocale,
  );

  const categoryEditForm = useForm<CategoryEditFormValues>({
    defaultValues: {
      name: category.name,
      status: category.status,
      translatedName: existingCategoryTranslation?.name ?? "",
      parentId: category.parentId ?? "",
    },
  });

  const { dirtyFields: categoryDirtyFields } = categoryEditForm.formState;

  return (
    <section
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : 1,
      }}
      className={cn(
        "border border-border/70 bg-background/55",
        depth === 0 ? "rounded-3xl p-5" : "rounded-2xl border-l-4 border-l-primary/30 p-4",
      )}
    >
      {deletes.dialog}
      {isEditingCategory ? (
        <form
          noValidate
          onSubmit={categoryEditForm.handleSubmit((values) => {
            const dirty = categoryDirtyFields;
            const translatedName = values.translatedName.trim();
            let categoryDone = false;
            let translationDone = !translatedName && !existingCategoryTranslation;
            const closeIfDone = () => {
              if (categoryDone && translationDone) {
                setEditingCategory(false);
              }
            };

            const categoryPayload: UpdateMenuCategoryRequest = {
              ...(dirty.name ? { name: values.name.trim() } : {}),
              ...(dirty.status ? { status: values.status } : {}),
              ...(values.parentId !== (category.parentId ?? "")
                ? { parentId: values.parentId || null }
                : {}),
            };
            if (Object.keys(categoryPayload).length === 0) {
              categoryDone = true;
              closeIfDone();
            } else {
              onUpdateCategory(category.menuCategoryId, categoryPayload, {
                onSuccess: () => {
                  categoryDone = true;
                  closeIfDone();
                },
              });
            }

            const translationCallbacks = {
              onSuccess: () => {
                translationDone = true;
                closeIfDone();
              },
            };
            if (translatedName) {
              onUpsertCategoryTranslation(
                category.menuCategoryId,
                targetLocale,
                { name: translatedName },
                translationCallbacks,
              );
            } else if (existingCategoryTranslation) {
              onDeleteCategoryTranslation(
                category.menuCategoryId,
                targetLocale,
                translationCallbacks,
              );
            }
          })}
          className="grid gap-3 rounded-2xl border border-primary/20 bg-primary/5 p-4"
        >
          <FieldGroup>
            <FieldLabel
              htmlFor={`category-edit-name-${category.menuCategoryId}`}
            >
              {t("categoryEditNameLabel")}
            </FieldLabel>
            <TextInput
              id={`category-edit-name-${category.menuCategoryId}`}
              disabled={isUpdatingCategory}
              maxLength={CATEGORY_NAME_MAX_LENGTH}
              aria-invalid={Boolean(categoryEditForm.formState.errors.name)}
              aria-describedby={
                categoryEditForm.formState.errors.name
                  ? `category-edit-name-error-${category.menuCategoryId}`
                  : undefined
              }
              {...categoryEditForm.register(
                "name",
                textRules(
                  t("fieldRequired"),
                  t("fieldMaxLength", { max: CATEGORY_NAME_MAX_LENGTH }),
                  CATEGORY_NAME_MAX_LENGTH,
                ),
              )}
            />
            <FieldError
              id={`category-edit-name-error-${category.menuCategoryId}`}
              message={categoryEditForm.formState.errors.name?.message}
            />
          </FieldGroup>

          <div className="grid gap-3 sm:grid-cols-2">
            <FieldGroup>
              <FieldLabel
                htmlFor={`category-edit-status-${category.menuCategoryId}`}
              >
                {t("categoryEditStatusLabel")}
              </FieldLabel>
              <SelectInput
                id={`category-edit-status-${category.menuCategoryId}`}
                disabled={isUpdatingCategory}
                {...categoryEditForm.register("status")}
              >
                {CATEGORY_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {t(`categoryStatus_${status}`)}
                  </option>
                ))}
              </SelectInput>
            </FieldGroup>

            <FieldGroup>
              <FieldLabel
                htmlFor={`category-edit-translated-name-${category.menuCategoryId}`}
              >
                {t("translationSectionTitle", { locale: targetLocale })}
              </FieldLabel>
              <TextInput
                id={`category-edit-translated-name-${category.menuCategoryId}`}
                placeholder={t("translationNameLabel")}
                disabled={isUpdatingCategory || isUpsertingCategoryTranslation}
                {...categoryEditForm.register("translatedName")}
              />
            </FieldGroup>
          </div>

          <FieldGroup>
            <FieldLabel
              htmlFor={`category-edit-parent-${category.menuCategoryId}`}
            >
              {t("categoryParentLabel")}
            </FieldLabel>
            <SelectInput
              id={`category-edit-parent-${category.menuCategoryId}`}
              disabled={isUpdatingCategory || !parentOptions.length}
              {...categoryEditForm.register("parentId")}
            >
              <option value="">{t("categoryParentNone")}</option>
              {parentOptions.map((option) => (
                <ParentOptionItem key={option.id} option={option} />
              ))}
            </SelectInput>
            <FieldHint>{t("categoryParentHint")}</FieldHint>
          </FieldGroup>

          <div className="flex flex-wrap gap-2">
            <Button
              type="submit"
              title={viewAsLock.title}
              size="sm"
              disabled={isUpdatingCategory || isUpsertingCategoryTranslation || viewAsLock.locked}
            >
              {isUpdatingCategory || isUpsertingCategoryTranslation ? (
                <Spinner />
              ) : null}
              {t("categoryEditSave")}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                categoryEditForm.reset({
                  name: category.name,
                  status: category.status,
                  translatedName: existingCategoryTranslation?.name ?? "",
                  parentId: category.parentId ?? "",
                });
                setEditingCategory(false);
              }}
            >
              {t("categoryEditCancel")}
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {canEdit ? (
              <button
                type="button"
                className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-full text-muted-foreground hover:bg-muted active:cursor-grabbing pointer-fine:size-auto pointer-fine:p-1"
                aria-label={t("categoryDragHandle")}
                {...attributes}
                {...listeners}
              >
                <GripVertical className="size-4" />
              </button>
            ) : null}
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              className="size-11 rounded-full pointer-fine:size-7"
              aria-expanded={!isCollapsed}
              aria-label={
                isCollapsed
                  ? t("categoryExpand", { name: category.name })
                  : t("categoryCollapse", { name: category.name })
              }
              onClick={() => setCollapsedByUser(!isCollapsedByUser)}
            >
              <ChevronDown
                className={cn("transition", !isCollapsed && "rotate-180")}
              />
            </Button>
            {depth > 0 ? (
              <CornerDownRight
                className="size-4 text-muted-foreground"
                aria-hidden="true"
              />
            ) : null}
            <CategoryHeading
              depth={depth}
              className={cn("font-semibold", HEADING_CLASSES[depth])}
            >
              {category.name}
            </CategoryHeading>
            {category.status !== "ACTIVE" ? (
              <Badge variant="secondary" className="gap-1">
                <EyeOff className="size-3" />
                {t(`categoryStatus_${category.status}`)}
              </Badge>
            ) : null}
            {canEdit ? (
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                aria-label={t("categoryEditAction")}
                onClick={() => {
                  categoryEditForm.reset({
                    name: category.name,
                    status: category.status,
                    translatedName: existingCategoryTranslation?.name ?? "",
                    parentId: category.parentId ?? "",
                  });
                  setEditingCategory(true);
                }}
              >
                <Pencil />
              </Button>
            ) : null}
            {canEdit ? (
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                className="size-11 text-destructive hover:text-destructive pointer-fine:size-7"
                disabled={deletes.busyId === category.menuCategoryId}
                aria-label={t("categoryDeleteAction", { name: category.name })}
                onClick={() =>
                  void deletes.deleteCategory({
                    menuCategoryId: category.menuCategoryId,
                    name: category.name,
                    itemCount: category.items.length,
                    childCount: category.children.length,
                  })
                }
              >
                {deletes.busyId === category.menuCategoryId ? (
                  <Spinner />
                ) : (
                  <Trash2 />
                )}
              </Button>
            ) : null}
            {canSchedule && category.availability !== undefined ? (
              <Button
                type="button"
                size="icon-xs"
                variant="ghost"
                className="size-11 pointer-fine:size-7"
                aria-label={t("categoryAvailabilityAction", {
                  name: category.name,
                })}
                onClick={() => setScheduleDialogOpen(true)}
              >
                <Clock />
              </Button>
            ) : null}
            {scheduleDialogOpen ? (
              <CategoryAvailabilityDialog
                accessToken={accessToken}
                menuCategoryId={category.menuCategoryId}
                categoryName={category.name}
                availability={category.availability ?? null}
                onClose={() => setScheduleDialogOpen(false)}
              />
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {category.availability ? (
              <Badge variant="secondary" className="gap-1">
                <Clock className="size-3" />
                {formatAvailabilitySummary(category.availability, locale) ||
                  t("categoryAvailabilityEveryDay")}
              </Badge>
            ) : null}
            {category.children.length ? (
              <Badge variant="secondary">
                {t("categorySubcategoriesCount", {
                  count: category.children.length,
                })}
              </Badge>
            ) : null}
            <Badge variant="outline">
              {t("categoryItemsCount", { count: category.items.length })}
            </Badge>
          </div>
        </div>
      )}

      {!isCollapsed && category.items.length ? (
        <DndContext
          sensors={itemSensors}
          accessibility={dndAccessibility}
          collisionDetection={closestCenter}
          onDragEnd={handleItemDragEnd}
        >
          <SortableContext
            items={category.items.map((item) => item.menuItemId)}
            strategy={rectSortingStrategy}
          >
            <ul className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-3">
              {category.items.map((item) => (
                <SortableItemCard
                  key={item.menuItemId}
                  item={item}
                  canEdit={canEdit}
                  availability={availability}
                  onEdit={() => setEditingItem(item)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      ) : !isCollapsed ? (
        <EmptyState description={t("categoryNoItems")} className="mt-4" />
      ) : null}

      {canEdit && !isCollapsed ? (
        <div className="mt-4">
          {isFormOpen ? (
            <form
              noValidate
              onSubmit={itemForm.handleSubmit((values) => {
                const { itemType, preparationStationId } = values;
                onAddItem(
                  category.menuCategoryId,
                  {
                    name: values.name.trim(),
                    description: values.description.trim() || undefined,
                    price: values.price.trim(),
                    itemType,
                    preparationStationId,
                    isAvailable: values.isAvailable,
                  },
                  {
                    onSuccess: (createdItem) => {
                      itemForm.reset({
                        name: "",
                        description: "",
                        price: "",
                        itemType,
                        preparationStationId,
                        isAvailable: true,
                      });
                      setFormOpen(false);
                      setEditingItem({
                        ...createdItem,
                        translations: createdItem.translations ?? [],
                      });
                    },
                  },
                );
              })}
              className="grid gap-4 rounded-3xl border border-primary/15 bg-primary/5 p-4"
            >
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">
                {t("itemFormEyebrow", { category: category.name })}
              </p>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FieldGroup>
                  <FieldLabel htmlFor={`item-name-${category.menuCategoryId}`}>
                    {t("itemNameLabel")}
                  </FieldLabel>
                  <TextInput
                    id={`item-name-${category.menuCategoryId}`}
                    placeholder={t("itemNamePlaceholder")}
                    disabled={isAddingItem}
                    maxLength={ITEM_NAME_MAX_LENGTH}
                    aria-invalid={Boolean(itemForm.formState.errors.name)}
                    aria-describedby={
                      itemForm.formState.errors.name
                        ? `item-name-error-${category.menuCategoryId}`
                        : undefined
                    }
                    {...itemForm.register(
                      "name",
                      textRules(
                        t("fieldRequired"),
                        t("fieldMaxLength", { max: ITEM_NAME_MAX_LENGTH }),
                        ITEM_NAME_MAX_LENGTH,
                      ),
                    )}
                  />
                  <FieldError
                    id={`item-name-error-${category.menuCategoryId}`}
                    message={itemForm.formState.errors.name?.message}
                  />
                </FieldGroup>

                <FieldGroup>
                  <FieldLabel htmlFor={`item-price-${category.menuCategoryId}`}>
                    {t("itemPriceLabel")}
                  </FieldLabel>
                  <TextInput
                    id={`item-price-${category.menuCategoryId}`}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={10 ** MAX_PRICE_DIGITS - 1}
                    step="1"
                    placeholder="5900"
                    disabled={isAddingItem}
                    aria-invalid={Boolean(itemForm.formState.errors.price)}
                    aria-describedby={
                      itemForm.formState.errors.price
                        ? `item-price-error-${category.menuCategoryId}`
                        : undefined
                    }
                    {...itemForm.register(
                      "price",
                      priceRules(t("fieldRequired"), t("priceInvalid")),
                    )}
                  />
                  <FieldError
                    id={`item-price-error-${category.menuCategoryId}`}
                    message={itemForm.formState.errors.price?.message}
                  />
                  <FieldHint>{t("itemPriceHint")}</FieldHint>
                </FieldGroup>

                <FieldGroup className="md:col-span-2">
                  <FieldLabel
                    htmlFor={`item-description-${category.menuCategoryId}`}
                  >
                    {t("itemDescriptionLabel")}
                  </FieldLabel>
                  <TextInput
                    id={`item-description-${category.menuCategoryId}`}
                    placeholder={t("itemDescriptionPlaceholder")}
                    disabled={isAddingItem}
                    maxLength={ITEM_DESCRIPTION_MAX_LENGTH}
                    {...itemForm.register("description")}
                  />
                </FieldGroup>

                <FieldGroup>
                  <FieldLabel htmlFor={`item-type-${category.menuCategoryId}`}>
                    {t("itemTypeLabel")}
                  </FieldLabel>
                  <SelectInput
                    id={`item-type-${category.menuCategoryId}`}
                    disabled={isAddingItem}
                    {...itemForm.register("itemType")}
                  >
                    {ITEM_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {t(`itemType_${type}`)}
                      </option>
                    ))}
                  </SelectInput>
                </FieldGroup>

                <FieldGroup>
                  <FieldLabel
                    htmlFor={`item-station-${category.menuCategoryId}`}
                  >
                    {t("itemStationLabel")}
                  </FieldLabel>
                  <SelectInput
                    id={`item-station-${category.menuCategoryId}`}
                    disabled={isAddingItem || !stations.length}
                    {...itemForm.register("preparationStationId", {
                      required: true,
                    })}
                  >
                    {stations.map((station) => (
                      <option
                        key={station.preparationStationId}
                        value={station.preparationStationId}
                      >
                        {station.name}
                      </option>
                    ))}
                  </SelectInput>
                  {!stations.length ? (
                    <FieldHint>
                      {stationsFailed
                        ? t("stationsErrorTitle")
                        : t("itemStationMissing")}
                    </FieldHint>
                  ) : null}
                </FieldGroup>
              </div>

              <CheckboxRow>
                <input
                  type="checkbox"
                  className="size-4 cursor-pointer accent-primary"
                  disabled={isAddingItem}
                  {...itemForm.register("isAvailable")}
                />
                {t("itemAvailableLabel")}
              </CheckboxRow>

              <FieldHint>{t("itemOptionsAfterSaveHint")}</FieldHint>

              <div className="flex flex-wrap gap-3">
                <Button
                  type="submit"
                  title={viewAsLock.title}
                  disabled={isAddingItem || !stations.length || viewAsLock.locked}
                >
                  {isAddingItem ? (
                    <Spinner />
                  ) : (
                    <UtensilsCrossed className="size-4" />
                  )}
                  {isAddingItem ? t("itemSubmitting") : t("itemSubmit")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFormOpen(false)}
                >
                  {t("itemCancel")}
                </Button>
              </div>
            </form>
          ) : (
            <Button
              type="button"
              variant="outline"
              data-tour="menu-add-item"
              onClick={() => setFormOpen(true)}
            >
              <PackagePlus className="size-4" />
              {t("itemOpenForm")}
            </Button>
          )}
        </div>
      ) : null}

      {editingItem ? (
        <EditItemDialog
          branchId={branchId}
          accessToken={accessToken}
          item={
            category.items.find(
              (item) => item.menuItemId === editingItem.menuItemId,
            ) ?? editingItem
          }
          categoryName={category.name}
          categoryId={category.menuCategoryId}
          moveTargets={moveTargets}
          stations={allStations}
          isUpdating={isUpdatingItem}
          isUploadingImage={isUploadingItemImage}
          isRemovingImage={isRemovingItemImage}
          isUpsertingTranslation={isUpsertingItemTranslation}
          targetLocale={targetLocale}
          onClose={() => setEditingItem(null)}
          onSave={(payload) => {
            onUpdateItem(editingItem.menuItemId, payload, {
              onSuccess: () => setEditingItem(null),
            });
          }}
          onUploadImage={(file) =>
            onUploadItemImage(editingItem.menuItemId, file)
          }
          onRemoveImage={() => onRemoveItemImage(editingItem.menuItemId)}
          onUpsertTranslation={(locale, payload) =>
            onUpsertItemTranslation(editingItem.menuItemId, locale, payload)
          }
          onDeleteTranslation={(locale) =>
            onDeleteItemTranslation(editingItem.menuItemId, locale)
          }
        />
      ) : null}

      {children && !isCollapsed ? (
        <div className="mt-5 border-t border-border/60 pt-4">{children}</div>
      ) : null}
    </section>
  );
}

type SortableItemCardProps = {
  item: MenuItemDetail;
  canEdit: boolean;
  availability: ReturnType<typeof useMenuAvailability> | null;
  onEdit: () => void;
};

function SortableItemCard({
  item,
  canEdit,
  availability,
  onEdit,
}: SortableItemCardProps) {
  const t = useTranslations("MenuStudio");
  const [isOptionsOpen, setOptionsOpen] = useState(false);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: item.menuItemId,
    disabled: !canEdit,
  });

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : 1,
      }}
      className={cn(
        "rounded-2xl border border-border/70 bg-card/72 p-4",
        !item.isAvailable && "opacity-60",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 gap-3">
          {item.imageUrl ? (
            <SafeImage
              src={item.imageUrl}
              alt=""
              width={44}
              height={44}
              className="size-11 shrink-0 rounded-xl object-cover"
            />
          ) : null}
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              {canEdit ? (
                <button
                  type="button"
                  className="flex size-11 shrink-0 cursor-grab touch-none items-center justify-center rounded-full text-muted-foreground hover:bg-muted active:cursor-grabbing pointer-fine:size-auto pointer-fine:p-1"
                  aria-label={t("itemDragHandle")}
                  {...attributes}
                  {...listeners}
                >
                  <GripVertical className="size-3.5" />
                </button>
              ) : null}
              <p className="font-medium">{item.name}</p>
              {canEdit ? (
                <Button
                  type="button"
                  size="icon-xs"
                  variant="ghost"
                  className="size-11 pointer-fine:size-7"
                  aria-label={t("itemEditActionNamed", { name: item.name })}
                  onClick={onEdit}
                >
                  <Pencil />
                </Button>
              ) : null}
            </div>
            {item.description ? (
              <p className="mt-1 line-clamp-2 text-sm leading-6 text-muted-foreground">
                {item.description}
              </p>
            ) : null}
          </div>
        </div>
        <p className="shrink-0 font-heading text-lg font-semibold text-primary">
          {formatMoney(item.price, "CLP")}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <Badge variant="secondary">{t(`itemType_${item.itemType}`)}</Badge>
        <Badge variant="outline">{item.preparationStation.name}</Badge>
        {!item.isAvailable ? (
          <Badge className="border-0 bg-muted text-muted-foreground">
            {t("itemUnavailable")}
          </Badge>
        ) : null}
      </div>

      <DietaryTagBadges tags={item.dietaryTags} className="mt-2" />
      {availability ? (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
          <span data-tour="menu-availability" className="flex items-center gap-3 text-sm">
            <AvailabilitySwitch
              checked={item.isAvailable}
              disabled={availability.pendingIds.has(item.menuItemId)}
              label={t("itemAvailabilitySwitch", { name: item.name })}
              onChange={(next) =>
                void availability.toggleItem(item.menuItemId, item.name, next)
              }
            />
            {item.isAvailable
              ? t("itemAvailabilityOn")
              : t("itemAvailabilityOff")}
          </span>
          {item.modifierGroups.length ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="min-h-11 rounded-full"
              onClick={() => setOptionsOpen(true)}
            >
              {t("itemAvailabilityOptions")}
            </Button>
          ) : null}
        </div>
      ) : null}
      {availability && isOptionsOpen ? (
        <OptionAvailabilityDialog
          item={item}
          availability={availability}
          onClose={() => setOptionsOpen(false)}
        />
      ) : null}
    </li>
  );
}

type EditItemFormValues = {
  name: string;
  description: string;
  price: string;
  sku: string;
  itemType: MenuItemType;
  preparationStationId: string;
  menuCategoryId: string;
  isAvailable: boolean;
  translatedName: string;
  translatedDescription: string;
  dietaryTags: DietaryTag[];
};

type EditItemDialogProps = {
  branchId: string;
  accessToken: string;
  item: MenuItemDetail;
  categoryName: string;
  categoryId: string;
  moveTargets: ParentOption[];
  stations: PreparationStation[];
  isUpdating: boolean;
  isUploadingImage: boolean;
  isRemovingImage: boolean;
  isUpsertingTranslation: boolean;
  targetLocale: string;
  onClose: () => void;
  onSave: (payload: UpdateMenuItemRequest) => void;
  onUploadImage: (file: File) => void;
  onRemoveImage: () => Promise<unknown>;
  onUpsertTranslation: (
    locale: string,
    payload: UpsertItemTranslationRequest,
  ) => void;
  onDeleteTranslation: (locale: string) => void;
};

function EditItemDialog({
  branchId,
  accessToken,
  item,
  categoryName,
  categoryId,
  moveTargets,
  stations,
  isUpdating,
  isUploadingImage,
  isRemovingImage,
  isUpsertingTranslation,
  targetLocale,
  onClose,
  onSave,
  onUploadImage,
  onRemoveImage,
  onUpsertTranslation,
  onDeleteTranslation,
}: EditItemDialogProps) {
  const viewAsLock = useViewAsLock();
  const t = useTranslations("MenuStudio");
  const imageInputRef = useRef<HTMLInputElement>(null);
  const tImage = useTranslations("ConfirmActions.menu.menu-item-image-remove");
  const tDiscard = useTranslations("ConfirmActions.menu.menu-item-unsaved-close");
  const { confirm, dialog: confirmDialog } = useConfirm();
  const deletes = useMenuDeletes(accessToken);
  const [isRemovingConfirm, setRemovingConfirm] = useState(false);
  const existingTranslation = item.translations.find(
    (translation) => translation.locale === targetLocale,
  );

  const form = useForm<EditItemFormValues>({
    defaultValues: {
      name: item.name,
      description: item.description ?? "",
      price: item.price.replace(/\.0+$/, ""),
      sku: item.sku ?? "",
      itemType: item.itemType,
      translatedName: existingTranslation?.name ?? "",
      translatedDescription: existingTranslation?.description ?? "",
      preparationStationId: item.preparationStation.preparationStationId,
      menuCategoryId: categoryId,
      isAvailable: item.isAvailable,
      dietaryTags: item.dietaryTags ?? [],
    },
  });

  const { isDirty, dirtyFields } = form.formState;
  const [isPreparingImage, setPreparingImage] = useState(false);
  const currentStationId = item.preparationStation.preparationStationId;
  const selectableStations = stations.filter(
    (station) =>
      station.status === "ACTIVE" ||
      station.preparationStationId === currentStationId,
  );
  const currentStationInactive = selectableStations.some(
    (station) =>
      station.preparationStationId === currentStationId &&
      station.status !== "ACTIVE",
  );

  const requestClose = async () => {
    if (isDirty) {
      const ok = await confirm({
        title: tDiscard("title"),
        description: tDiscard("description"),
        impact: tDiscard("impact", { name: item.name }),
        confirmLabel: tDiscard("confirm"),
        tone: "warning",
      });
      if (!ok) {
        return;
      }
    }
    onClose();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && requestClose()}>
      <DialogContent className="max-h-[92dvh] gap-0 overflow-hidden p-0 max-w-5xl grid-rows-[auto_minmax(0,1fr)_auto]">
        {confirmDialog}
        {deletes.dialog}
        <ConfirmDialog
          open={isRemovingConfirm}
          onOpenChange={setRemovingConfirm}
          title={tImage("title")}
          description={tImage("description")}
          impact={tImage("impact", { name: item.name })}
          confirmLabel={tImage("confirm")}
          tone="destructive"
          isPending={isRemovingImage}
          onConfirm={() =>
            onRemoveImage().then(
              () => setRemovingConfirm(false),
              () => undefined,
            )
          }
        />
        <DialogHeader className="border-b border-border/60 p-5 pr-14">
          <DialogTitle>
            {t("itemEditFormEyebrow", { category: categoryName })}
          </DialogTitle>
        </DialogHeader>

        <div className="grid min-h-0 gap-6 overflow-y-auto p-5 grid-cols-1 lg:grid-cols-2">
          <div className="grid min-w-0 grid-cols-1 content-start gap-5">
            <div className="flex items-center gap-4">
              <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border/70 bg-muted">
                {item.imageUrl ? (
                  <SafeImage
                    src={item.imageUrl}
                    alt=""
                    width={80}
                    height={80}
                    className="size-full object-cover"
                  />
                ) : (
                  <ImageIcon className="size-6 text-muted-foreground" />
                )}
              </div>
              <div className="flex flex-1 flex-col gap-2">
                <p className="text-sm font-medium">{t("itemImageLabel")}</p>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (!file) {
                      return;
                    }
                    if (validateImageFile(file) === "type") {
                      toast.error(t("optionImageTypeError"));
                      return;
                    }
                    setPreparingImage(true);
                    void resizeImageForUpload(file).then((prepared) => {
                      setPreparingImage(false);
                      if (prepared.size > UPLOAD_IMAGE_MAX_BYTES) {
                        toast.error(t("itemImageSizeError"));
                        return;
                      }
                      onUploadImage(prepared);
                    });
                  }}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isUploadingImage || isPreparingImage}
                    onClick={() => imageInputRef.current?.click()}
                  >
                    {isUploadingImage || isPreparingImage ? <Spinner /> : null}
                    {item.imageUrl
                      ? t("itemImageReplace")
                      : t("itemImageUpload")}
                  </Button>
                  {item.imageUrl ? (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="min-h-11"
                      disabled={isRemovingImage}
                      onClick={() => setRemovingConfirm(true)}
                    >
                      {isRemovingImage ? <Spinner /> : null}
                      {t("itemImageRemove")}
                    </Button>
                  ) : null}
                </div>
                <FieldHint>{t("itemImageHint")}</FieldHint>
              </div>
            </div>

            <form
              id="edit-item-form"
              noValidate
              onSubmit={form.handleSubmit((values) => {
                const payload: UpdateMenuItemRequest = {
                  ...(dirtyFields.name ? { name: values.name.trim() } : {}),
                  ...(dirtyFields.description
                    ? { description: values.description.trim() }
                    : {}),
                  ...(dirtyFields.price ? { price: values.price.trim() } : {}),
                  ...(dirtyFields.sku ? { sku: values.sku.trim() } : {}),
                  ...(dirtyFields.itemType ? { itemType: values.itemType } : {}),
                  ...(dirtyFields.preparationStationId
                    ? { preparationStationId: values.preparationStationId }
                    : {}),
                  ...(values.menuCategoryId !== categoryId
                    ? { menuCategoryId: values.menuCategoryId }
                    : {}),
                  ...(dirtyFields.isAvailable
                    ? { isAvailable: values.isAvailable }
                    : {}),
                  ...(sameTags(values.dietaryTags, item.dietaryTags ?? [])
                    ? {}
                    : { dietaryTags: values.dietaryTags }),
                };

                if (dirtyFields.translatedName || dirtyFields.translatedDescription) {
                  const translatedName = values.translatedName.trim();
                  if (translatedName) {
                    onUpsertTranslation(targetLocale, {
                      name: translatedName,
                      description:
                        values.translatedDescription.trim() || undefined,
                    });
                  } else if (existingTranslation) {
                    onDeleteTranslation(targetLocale);
                  }
                }

                if (Object.keys(payload).length === 0) {
                  onClose();
                  return;
                }
                onSave(payload);
              })}
              className="grid gap-4"
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <FieldGroup>
                  <FieldLabel htmlFor="edit-item-name">
                    {t("itemNameLabel")}
                  </FieldLabel>
                  <TextInput
                    id="edit-item-name"
                    disabled={isUpdating}
                    maxLength={ITEM_NAME_MAX_LENGTH}
                    aria-invalid={Boolean(form.formState.errors.name)}
                    aria-describedby={
                      form.formState.errors.name
                        ? "edit-item-name-error"
                        : undefined
                    }
                    {...form.register(
                      "name",
                      textRules(
                        t("fieldRequired"),
                        t("fieldMaxLength", { max: ITEM_NAME_MAX_LENGTH }),
                        ITEM_NAME_MAX_LENGTH,
                      ),
                    )}
                  />
                  <FieldError
                    id="edit-item-name-error"
                    message={form.formState.errors.name?.message}
                  />
                </FieldGroup>

                <FieldGroup>
                  <FieldLabel htmlFor="edit-item-price">
                    {t("itemPriceLabel")}
                  </FieldLabel>
                  <TextInput
                    id="edit-item-price"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={10 ** MAX_PRICE_DIGITS - 1}
                    step="1"
                    disabled={isUpdating}
                    aria-invalid={Boolean(form.formState.errors.price)}
                    aria-describedby={
                      form.formState.errors.price
                        ? "edit-item-price-error"
                        : undefined
                    }
                    {...form.register(
                      "price",
                      priceRules(t("fieldRequired"), t("priceInvalid")),
                    )}
                  />
                  <FieldError
                    id="edit-item-price-error"
                    message={form.formState.errors.price?.message}
                  />
                  <FieldHint>{t("itemPriceHint")}</FieldHint>
                </FieldGroup>

                <FieldGroup className="md:col-span-2">
                  <FieldLabel htmlFor="edit-item-description">
                    {t("itemDescriptionLabel")}
                  </FieldLabel>
                  <TextInput
                    id="edit-item-description"
                    disabled={isUpdating}
                    maxLength={ITEM_DESCRIPTION_MAX_LENGTH}
                    {...form.register("description")}
                  />
                </FieldGroup>

                <FieldGroup>
                  <FieldLabel htmlFor="edit-item-type">
                    {t("itemTypeLabel")}
                  </FieldLabel>
                  <SelectInput
                    id="edit-item-type"
                    disabled={isUpdating}
                    {...form.register("itemType")}
                  >
                    {ITEM_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {t(`itemType_${type}`)}
                      </option>
                    ))}
                  </SelectInput>
                </FieldGroup>

                <FieldGroup>
                  <FieldLabel htmlFor="edit-item-station">
                    {t("itemStationLabel")}
                  </FieldLabel>
                  <SelectInput
                    id="edit-item-station"
                    disabled={isUpdating || !stations.length}
                    aria-invalid={Boolean(form.formState.errors.preparationStationId)}
                    {...form.register("preparationStationId", {
                      required: true,
                    })}
                  >
                    {selectableStations.map((station) => (
                      <option
                        key={station.preparationStationId}
                        value={station.preparationStationId}
                      >
                        {station.status === "ACTIVE"
                          ? station.name
                          : t("itemStationInactiveOption", {
                              name: station.name,
                            })}
                      </option>
                    ))}
                  </SelectInput>
                  <FieldError
                    message={
                      form.formState.errors.preparationStationId
                        ? t("itemStationRequired")
                        : undefined
                    }
                  />
                  {currentStationInactive ? (
                    <FieldHint>{t("itemStationInactiveHint")}</FieldHint>
                  ) : null}
                </FieldGroup>

                {moveTargets.length > 1 ? (
                  <FieldGroup>
                    <FieldLabel htmlFor="edit-item-category">
                      {t("itemMoveToLabel")}
                    </FieldLabel>
                    <SelectInput
                      id="edit-item-category"
                      disabled={isUpdating}
                      {...form.register("menuCategoryId")}
                    >
                      {moveTargets.map((option) => (
                        <ParentOptionItem key={option.id} option={option} />
                      ))}
                    </SelectInput>
                  </FieldGroup>
                ) : null}
              </div>

              <CheckboxRow>
                <input
                  type="checkbox"
                  className="size-4 cursor-pointer accent-primary"
                  disabled={isUpdating}
                  {...form.register("isAvailable")}
                />
                {t("itemAvailableLabel")}
              </CheckboxRow>

              <Controller
                control={form.control}
                name="dietaryTags"
                render={({ field }) => (
                  <DietaryTagPicker
                    value={field.value}
                    disabled={isUpdating}
                    onChange={field.onChange}
                  />
                )}
              />

              <div className="grid gap-4 rounded-2xl border border-border/70 bg-background/50 p-4 grid-cols-1 md:grid-cols-2">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground md:col-span-2">
                  {t("translationSectionTitle", { locale: targetLocale })}
                </p>

                <FieldGroup>
                  <FieldLabel htmlFor="edit-item-translated-name">
                    {t("translationNameLabel")}
                  </FieldLabel>
                  <TextInput
                    id="edit-item-translated-name"
                    disabled={isUpdating || isUpsertingTranslation}
                    {...form.register("translatedName")}
                  />
                </FieldGroup>

                <FieldGroup>
                  <FieldLabel htmlFor="edit-item-translated-description">
                    {t("translationDescriptionLabel")}
                  </FieldLabel>
                  <TextInput
                    id="edit-item-translated-description"
                    disabled={isUpdating || isUpsertingTranslation}
                    {...form.register("translatedDescription")}
                  />
                </FieldGroup>

                <FieldHint className="md:col-span-2">
                  {t("translationHint")}
                </FieldHint>
              </div>
            </form>
          </div>

          <ModifierGroupsEditor
            branchId={branchId}
            accessToken={accessToken}
            item={item}
            targetLocale={targetLocale}
          />
        </div>

        <div className="flex flex-wrap justify-end gap-3 border-t border-border/60 bg-card p-4">
          <Button
            type="button"
            variant="ghost"
            className="mr-auto text-destructive hover:text-destructive"
            disabled={deletes.busyId === item.menuItemId}
            onClick={() =>
              void deletes.deleteItem(item).then((deleted) => {
                if (deleted) {
                  onClose();
                }
              })
            }
          >
            {deletes.busyId === item.menuItemId ? <Spinner /> : <Trash2 />}
            {t("itemDeleteAction")}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={requestClose}
          >
            {t("itemCancel")}
          </Button>
          <Button
            type="submit"
            title={viewAsLock.title}
            form="edit-item-form"
            disabled={isUpdating || !stations.length || viewAsLock.locked}
          >
            {isUpdating ? <Spinner /> : null}
            {isUpdating ? t("itemUpdateSubmitting") : t("itemUpdateSubmit")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
