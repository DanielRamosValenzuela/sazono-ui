import type {
  MenuDetail,
  MenuTranslation,
  ModifierGroup,
  ModifierOption,
} from "@/shared/types/menu";

function baseLocale(locale: string) {
  return locale.trim().toLowerCase().split(/[-_]/)[0];
}

export function translatedName(
  translations: MenuTranslation[] | undefined,
  locale: string,
): string | undefined {
  const base = baseLocale(locale);
  const match = translations?.find((entry) => baseLocale(entry.locale) === base);
  const name = match?.name.trim();
  return name ? name : undefined;
}

function translatedDescription(
  translations: MenuTranslation[] | undefined,
  locale: string,
): string | undefined {
  const base = baseLocale(locale);
  const match = translations?.find((entry) => baseLocale(entry.locale) === base);
  const description = match?.description?.trim();
  return description ? description : undefined;
}

function localizeOption(option: ModifierOption, locale: string): ModifierOption {
  return {
    ...option,
    name: translatedName(option.translations, locale) ?? option.name,
    childGroups: option.childGroups?.map((group) =>
      localizeGroup(group, locale),
    ),
  };
}

function localizeGroup(group: ModifierGroup, locale: string): ModifierGroup {
  return {
    ...group,
    name: translatedName(group.translations, locale) ?? group.name,
    options: group.options.map((option) => localizeOption(option, locale)),
  };
}

export function localizeMenuDetail(menu: MenuDetail, locale: string): MenuDetail {
  if (baseLocale(locale) === baseLocale(menu.defaultLanguage)) {
    return menu;
  }

  return {
    ...menu,
    categories: menu.categories.map((category) => ({
      ...category,
      name: translatedName(category.translations, locale) ?? category.name,
      items: category.items.map((item) => ({
        ...item,
        name: translatedName(item.translations, locale) ?? item.name,
        description:
          translatedDescription(item.translations, locale) ?? item.description,
        modifierGroups: item.modifierGroups.map((group) =>
          localizeGroup(group, locale),
        ),
      })),
    })),
  };
}
