import { ApiError, apiRequest } from "@/shared/api/http-client";
import type {
  CategoryAvailability,
  CreatedMenuItem,
  CreateMenuCategoryRequest,
  CreateMenuItemRequest,
  CreateMenuRequest,
  CreateModifierGroupRequest,
  CreateModifierOptionRequest,
  CreatePreparationStationRequest,
  DuplicateMenuRequest,
  MenuCategory,
  MenuDetail,
  PublishedMenuDetail,
  MenuSummary,
  MenuTranslation,
  ModifierGroup,
  ModifierOption,
  PreparationStation,
  PublishCheck,
  RenameMenuRequest,
  ReorderMenuCategoriesRequest,
  ReorderMenuItemsRequest,
  SetMenuItemModifierGroupsRequest,
  UpdateMenuCategoryRequest,
  UpdateMenuItemRequest,
  UpdateModifierGroupRequest,
  UpdateModifierOptionRequest,
  UpdatePreparationStationRequest,
  UpsertCategoryTranslationRequest,
  UpsertItemTranslationRequest,
  UpsertModifierTranslationRequest,
} from "@/shared/types/menu";

export const menusApi = {
  listPreparationStations(token: string, branchId: string) {
    return apiRequest<PreparationStation[]>(
      `/menus/preparation-stations?branchId=${encodeURIComponent(branchId)}`,
      {
        token,
      }
    );
  },
  createPreparationStation(
    token: string,
    payload: CreatePreparationStationRequest
  ) {
    return apiRequest<PreparationStation>("/menus/preparation-stations", {
      method: "POST",
      token,
      body: payload,
    });
  },
  updatePreparationStation(
    token: string,
    preparationStationId: string,
    payload: UpdatePreparationStationRequest
  ) {
    return apiRequest<PreparationStation>(
      `/menus/preparation-stations/${preparationStationId}`,
      {
        method: "PATCH",
        token,
        body: payload,
      }
    );
  },
  async getPublishedMenu(
    token: string,
    branchId: string
  ): Promise<MenuDetail | null> {
    try {
      return await apiRequest<MenuDetail>(
        `/menus/published?branchId=${encodeURIComponent(branchId)}`,
        { token }
      );
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        return null;
      }
      if (!(error instanceof ApiError && error.status === 400)) {
        throw error;
      }
    }

    const menus = await menusApi.listMenus(token, branchId);
    const published = menus.find((menu) => menu.status === "PUBLISHED");
    return published ? menusApi.getMenuDetail(token, published.menuId) : null;
  },
  async getPublishCheck(
    token: string,
    menuId: string
  ): Promise<PublishCheck | null> {
    try {
      return await apiRequest<PublishCheck>(`/menus/${menuId}/publish-check`, {
        token,
      });
    } catch (error) {
      if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
        return null;
      }
      throw error;
    }
  },
  setMenuItemAvailability(
    token: string,
    menuItemId: string,
    isAvailable: boolean
  ) {
    return apiRequest<{ menuItemId: string; isAvailable: boolean }>(
      `/menus/items/${menuItemId}/availability`,
      { method: "PATCH", token, body: { isAvailable } }
    );
  },
  setCategoryAvailability(
    token: string,
    menuCategoryId: string,
    availability: CategoryAvailability | null
  ) {
    return apiRequest<{
      menuCategoryId: string;
      menuId: string;
      availability: CategoryAvailability | null;
    }>(`/menus/categories/${menuCategoryId}/availability`, {
      method: "PATCH",
      token,
      body: { availability },
    });
  },
  setModifierOptionAvailability(
    token: string,
    modifierOptionId: string,
    isAvailable: boolean
  ) {
    return apiRequest<{ modifierOptionId: string; isAvailable: boolean }>(
      `/menus/modifier-options/${modifierOptionId}/availability`,
      { method: "PATCH", token, body: { isAvailable } }
    );
  },
  deleteMenuItemTranslation(
    token: string,
    menuItemId: string,
    locale: string
  ) {
    return apiRequest<void>(
      `/menus/items/${menuItemId}/translations/${locale}`,
      { method: "DELETE", token }
    );
  },
  deleteMenuCategoryTranslation(
    token: string,
    menuCategoryId: string,
    locale: string
  ) {
    return apiRequest<void>(
      `/menus/categories/${menuCategoryId}/translations/${locale}`,
      { method: "DELETE", token }
    );
  },
  deleteMenuItem(token: string, menuItemId: string) {
    return apiRequest<void>(`/menus/items/${menuItemId}`, {
      method: "DELETE",
      token,
    });
  },
  deleteMenuCategory(token: string, menuCategoryId: string, cascade = false) {
    return apiRequest<void>(
      `/menus/categories/${menuCategoryId}${cascade ? "?cascade=true" : ""}`,
      { method: "DELETE", token }
    );
  },
  deleteModifierGroup(
    token: string,
    modifierGroupId: string,
    detach = false
  ) {
    return apiRequest<void>(
      `/menus/modifier-groups/${modifierGroupId}${detach ? "?detach=true" : ""}`,
      { method: "DELETE", token }
    );
  },
  deleteModifierOption(token: string, modifierOptionId: string) {
    return apiRequest<void>(`/menus/modifier-options/${modifierOptionId}`, {
      method: "DELETE",
      token,
    });
  },
  listMenus(token: string, branchId: string) {
    return apiRequest<MenuSummary[]>(
      `/menus?branchId=${encodeURIComponent(branchId)}`,
      {
        token,
      }
    );
  },
  createMenu(token: string, payload: CreateMenuRequest) {
    return apiRequest<MenuSummary>("/menus", {
      method: "POST",
      token,
      body: payload,
    });
  },
  duplicateMenu(token: string, menuId: string, payload: DuplicateMenuRequest) {
    return apiRequest<MenuDetail>(`/menus/${menuId}/duplicate`, {
      method: "POST",
      token,
      body: payload,
    });
  },
  renameMenu(token: string, menuId: string, payload: RenameMenuRequest) {
    return apiRequest<MenuSummary>(`/menus/${menuId}`, {
      method: "PATCH",
      token,
      body: payload,
    });
  },
  deleteMenu(token: string, menuId: string) {
    return apiRequest<void>(`/menus/${menuId}`, {
      method: "DELETE",
      token,
    });
  },
  getMenuDetail(token: string, menuId: string) {
    return apiRequest<MenuDetail>(`/menus/${menuId}`, {
      token,
    });
  },
  createMenuCategory(
    token: string,
    menuId: string,
    payload: CreateMenuCategoryRequest
  ) {
    return apiRequest<MenuCategory>(`/menus/${menuId}/categories`, {
      method: "POST",
      token,
      body: payload,
    });
  },
  createMenuItem(
    token: string,
    menuCategoryId: string,
    payload: CreateMenuItemRequest
  ) {
    return apiRequest<CreatedMenuItem>(
      `/menus/categories/${menuCategoryId}/items`,
      {
        method: "POST",
        token,
        body: payload,
      }
    );
  },
  publishMenu(token: string, menuId: string) {
    return apiRequest<PublishedMenuDetail>(`/menus/${menuId}/publish`, {
      method: "POST",
      token,
    });
  },
  updateMenuCategory(
    token: string,
    menuCategoryId: string,
    payload: UpdateMenuCategoryRequest
  ) {
    return apiRequest<MenuCategory>(`/menus/categories/${menuCategoryId}`, {
      method: "PATCH",
      token,
      body: payload,
    });
  },
  updateMenuItem(
    token: string,
    menuItemId: string,
    payload: UpdateMenuItemRequest
  ) {
    return apiRequest<CreatedMenuItem>(`/menus/items/${menuItemId}`, {
      method: "PATCH",
      token,
      body: payload,
    });
  },
  reorderMenuCategories(
    token: string,
    menuId: string,
    payload: ReorderMenuCategoriesRequest
  ) {
    return apiRequest<{ reorderedCount: number }>(
      `/menus/${menuId}/categories/reorder`,
      {
        method: "PATCH",
        token,
        body: payload,
      }
    );
  },
  reorderMenuItems(
    token: string,
    menuCategoryId: string,
    payload: ReorderMenuItemsRequest
  ) {
    return apiRequest<{ reorderedCount: number }>(
      `/menus/categories/${menuCategoryId}/items/reorder`,
      {
        method: "PATCH",
        token,
        body: payload,
      }
    );
  },
  uploadMenuItemImage(token: string, menuItemId: string, file: File) {
    const formData = new FormData();
    formData.append("file", file);

    return apiRequest<CreatedMenuItem>(`/menus/items/${menuItemId}/media`, {
      method: "POST",
      token,
      body: formData,
    });
  },
  uploadModifierOptionImage(token: string, modifierOptionId: string, file: File) {
    const formData = new FormData();
    formData.append("file", file);

    return apiRequest<ModifierOption>(
      `/menus/modifier-options/${modifierOptionId}/image`,
      { method: "POST", token, body: formData }
    );
  },
  removeModifierOptionImage(token: string, modifierOptionId: string) {
    return apiRequest<ModifierOption>(
      `/menus/modifier-options/${modifierOptionId}/image`,
      { method: "DELETE", token }
    );
  },
  removeMenuItemImage(token: string, menuItemId: string) {
    return apiRequest<CreatedMenuItem>(`/menus/items/${menuItemId}/media`, {
      method: "DELETE",
      token,
    });
  },
  upsertMenuCategoryTranslation(
    token: string,
    menuCategoryId: string,
    locale: string,
    payload: UpsertCategoryTranslationRequest
  ) {
    return apiRequest<MenuTranslation>(
      `/menus/categories/${menuCategoryId}/translations/${locale}`,
      {
        method: "PUT",
        token,
        body: payload,
      }
    );
  },
  upsertMenuItemTranslation(
    token: string,
    menuItemId: string,
    locale: string,
    payload: UpsertItemTranslationRequest
  ) {
    return apiRequest<MenuTranslation>(
      `/menus/items/${menuItemId}/translations/${locale}`,
      {
        method: "PUT",
        token,
        body: payload,
      }
    );
  },
  upsertModifierGroupTranslation(
    token: string,
    modifierGroupId: string,
    locale: string,
    payload: UpsertModifierTranslationRequest
  ) {
    return apiRequest<MenuTranslation>(
      `/menus/modifier-groups/${modifierGroupId}/translations/${locale}`,
      { method: "PUT", token, body: payload }
    );
  },
  deleteModifierGroupTranslation(
    token: string,
    modifierGroupId: string,
    locale: string
  ) {
    return apiRequest<void>(
      `/menus/modifier-groups/${modifierGroupId}/translations/${locale}`,
      { method: "DELETE", token }
    );
  },
  upsertModifierOptionTranslation(
    token: string,
    modifierOptionId: string,
    locale: string,
    payload: UpsertModifierTranslationRequest
  ) {
    return apiRequest<MenuTranslation>(
      `/menus/modifier-options/${modifierOptionId}/translations/${locale}`,
      { method: "PUT", token, body: payload }
    );
  },
  deleteModifierOptionTranslation(
    token: string,
    modifierOptionId: string,
    locale: string
  ) {
    return apiRequest<void>(
      `/menus/modifier-options/${modifierOptionId}/translations/${locale}`,
      { method: "DELETE", token }
    );
  },
  listModifierGroups(token: string, branchId: string) {
    return apiRequest<ModifierGroup[]>(
      `/menus/modifier-groups?branchId=${encodeURIComponent(branchId)}`,
      {
        token,
      }
    );
  },
  createModifierGroup(token: string, payload: CreateModifierGroupRequest) {
    return apiRequest<ModifierGroup>("/menus/modifier-groups", {
      method: "POST",
      token,
      body: payload,
    });
  },
  updateModifierGroup(
    token: string,
    modifierGroupId: string,
    payload: UpdateModifierGroupRequest
  ) {
    return apiRequest<ModifierGroup>(`/menus/modifier-groups/${modifierGroupId}`, {
      method: "PATCH",
      token,
      body: payload,
    });
  },
  createModifierOption(
    token: string,
    modifierGroupId: string,
    payload: CreateModifierOptionRequest
  ) {
    return apiRequest<ModifierOption>(
      `/menus/modifier-groups/${modifierGroupId}/options`,
      {
        method: "POST",
        token,
        body: payload,
      }
    );
  },
  updateModifierOption(
    token: string,
    modifierOptionId: string,
    payload: UpdateModifierOptionRequest
  ) {
    return apiRequest<ModifierOption>(`/menus/modifier-options/${modifierOptionId}`, {
      method: "PATCH",
      token,
      body: payload,
    });
  },
  setMenuItemModifierGroups(
    token: string,
    menuItemId: string,
    payload: SetMenuItemModifierGroupsRequest
  ) {
    return apiRequest<ModifierGroup[]>(
      `/menus/items/${menuItemId}/modifier-groups`,
      {
        method: "PUT",
        token,
        body: payload,
      }
    );
  },
};
