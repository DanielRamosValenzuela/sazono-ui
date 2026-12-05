import type { DietaryTag } from "@/shared/lib/dietary-tags";

export type MenuStatus = "DRAFT" | "PUBLISHED" | "ARCHIVED";

export type MenuCategoryStatus = "ACTIVE" | "HIDDEN" | "ARCHIVED";

export type MenuItemType =
  | "FOOD"
  | "DRINK"
  | "DESSERT"
  | "PACKAGED"
  | "SERVICE";

export type PreparationStationType =
  | "KITCHEN"
  | "BAR"
  | "DESSERT"
  | "COFFEE"
  | "OTHER";

export type PreparationStationStatus = "ACTIVE" | "INACTIVE";

export interface PreparationStation {
  preparationStationId: string;
  branchId: string;
  name: string;
  stationType: PreparationStationType;
  status: PreparationStationStatus;
}

export interface PreparationStationSummary {
  preparationStationId: string;
  name: string;
  stationType: PreparationStationType;
  status: PreparationStationStatus;
}

export interface MenuSummary {
  menuId: string;
  branchId: string;
  name: string;
  status: MenuStatus;
  version: number;
  defaultLanguage: string;
  publishedAt: string | null;
  isDefaultMenu: boolean;
  categoryCount: number;
  itemCount: number;
}

export interface MenuTranslation {
  locale: string;
  name: string;
  description: string | null;
}

export type ModifierSelectionType = "ONE" | "MANY";

export interface ModifierOption {
  modifierOptionId: string;
  name: string;
  priceDelta: string;
  isAvailable: boolean;
  sortOrder: number;
  imageUrl: string | null;
  childGroups?: ModifierGroup[];
  translations?: MenuTranslation[];
}

export interface ModifierGroup {
  modifierGroupId: string;
  branchId: string;
  name: string;
  selectionType: ModifierSelectionType;
  minSelect: number;
  maxSelect: number | null;
  isRequired: boolean;
  sortOrder: number;
  parentOptionId?: string | null;
  depth?: number;
  options: ModifierOption[];
  translations?: MenuTranslation[];
}

export interface MenuItemDetail {
  menuItemId: string;
  name: string;
  description: string | null;
  price: string;
  sku: string | null;
  itemType: MenuItemType;
  isAvailable: boolean;
  sortOrder: number;
  imageUrl: string | null;
  dietaryTags?: DietaryTag[];
  translations: MenuTranslation[];
  preparationStation: PreparationStationSummary;
  modifierGroups: ModifierGroup[];
}

export interface CategoryAvailability {
  days: number[] | null;
  from: string | null;
  until: string | null;
}

export interface ScheduleHiddenCategory {
  menuCategoryId: string;
  name: string;
  nextAvailableAt: string | null;
}

export type OrderingClosedReason = "MANUAL" | "OUTSIDE_HOURS";

export interface SetCategoryAvailabilityRequest {
  availability: CategoryAvailability | null;
}

export interface MenuCategoryDetail {
  menuCategoryId: string;
  name: string;
  sortOrder: number;
  status: MenuCategoryStatus;
  parentId: string | null;
  availability?: CategoryAvailability | null;
  translations: MenuTranslation[];
  items: MenuItemDetail[];
}

export interface MenuPublishWarning {
  code: "OPTION_REQUIRED_SUBGROUP_UNAVAILABLE";
  optionName: string;
  groupName: string;
}

export type PublishIssueCode =
  | "NO_ORDERABLE_ITEMS"
  | "ITEM_UNSATISFIABLE_GROUP"
  | "ITEM_STATION_INACTIVE"
  | "ITEM_PRICE_ZERO"
  | "GROUP_EMPTY"
  | "ITEM_PRICE_INVALID";

export interface PublishIssue {
  code: PublishIssueCode | (string & {});
  message?: string;
  itemName?: string;
  groupName?: string;
  optionName?: string;
}

export interface PublishCheck {
  errors: PublishIssue[];
  warnings: PublishIssue[];
}

export interface PublishedMenuDetail extends MenuDetail {
  warnings: MenuPublishWarning[];
}

export interface MenuDetail {
  menuId: string;
  branchId: string;
  name: string;
  status: MenuStatus;
  version: number;
  defaultLanguage: string;
  publishedAt: string | null;
  isDefaultMenu: boolean;
  qrOrderingEnabled?: boolean;
  orderingClosedReason?: OrderingClosedReason | null;
  nextOpenAt?: string | null;
  timeZone?: string;
  hasSchedule?: boolean;
  hiddenCategories?: ScheduleHiddenCategory[];
  scheduleHidden?: ScheduleHiddenCategory[];
  restaurantName?: string;
  branchName?: string;
  table?: { code: string; name: string };
  categories: MenuCategoryDetail[];
}

export interface MenuCategory {
  menuCategoryId: string;
  menuId: string;
  name: string;
  sortOrder: number;
  status: MenuCategoryStatus;
  parentId: string | null;
}

export interface CreatePreparationStationRequest {
  branchId: string;
  name: string;
  stationType: PreparationStationType;
}

export interface UpdatePreparationStationRequest {
  name?: string;
  stationType?: PreparationStationType;
  status?: PreparationStationStatus;
  confirm?: boolean;
}

export interface StationInUseDetails {
  code: "STATION_IN_USE";
  count: number;
  items?: string[];
}

export interface CreateMenuRequest {
  branchId: string;
  name: string;
  defaultLanguage: string;
}

export interface CreateMenuCategoryRequest {
  name: string;
  sortOrder?: number;
  parentId?: string;
}

export interface CreateMenuItemRequest {
  name: string;
  description?: string;
  price: string;
  sku?: string;
  itemType: MenuItemType;
  preparationStationId: string;
  isAvailable?: boolean;
}

export interface CreatedMenuItem extends MenuItemDetail {
  menuCategoryId: string;
}

export interface UpdateMenuCategoryRequest {
  name?: string;
  sortOrder?: number;
  status?: MenuCategoryStatus;
  parentId?: string | null;
}

export interface UpdateMenuItemRequest {
  name?: string;
  description?: string | null;
  price?: string;
  sku?: string | null;
  itemType?: MenuItemType;
  preparationStationId?: string;
  menuCategoryId?: string;
  isAvailable?: boolean;
  sortOrder?: number;
  dietaryTags?: DietaryTag[];
}

export interface ReorderMenuCategoriesRequest {
  orderedCategoryIds: string[];
}

export interface ReorderMenuItemsRequest {
  orderedItemIds: string[];
}

export interface UpsertCategoryTranslationRequest {
  name: string;
}

export interface UpsertModifierTranslationRequest {
  name: string;
}

export interface UpsertItemTranslationRequest {
  name: string;
  description?: string;
}

export interface CreateModifierGroupRequest {
  branchId: string;
  name: string;
  selectionType: ModifierSelectionType;
  minSelect?: number;
  maxSelect?: number;
  isRequired?: boolean;
  sortOrder?: number;
  parentOptionId?: string;
}

export interface UpdateModifierGroupRequest {
  name?: string;
  selectionType?: ModifierSelectionType;
  minSelect?: number;
  maxSelect?: number | null;
  isRequired?: boolean;
  sortOrder?: number;
}

export interface CreateModifierOptionRequest {
  name: string;
  priceDelta?: string;
  isAvailable?: boolean;
  sortOrder?: number;
}

export interface UpdateModifierOptionRequest {
  name?: string;
  priceDelta?: string;
  isAvailable?: boolean;
  sortOrder?: number;
}

export interface SetMenuItemModifierGroupsRequest {
  modifierGroupIds: string[];
}

export interface DuplicateMenuRequest {
  name?: string;
}

export interface RenameMenuRequest {
  name: string;
}
