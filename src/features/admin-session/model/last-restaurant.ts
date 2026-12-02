const LAST_RESTAURANT_KEY = "sazono-last-restaurant-slug";

export function getLastRestaurantSlug(): string | null {
  try {
    return window.localStorage.getItem(LAST_RESTAURANT_KEY);
  } catch {
    return null;
  }
}

export function rememberRestaurantSlug(slug: string) {
  try {
    window.localStorage.setItem(LAST_RESTAURANT_KEY, slug);
  } catch {
    return;
  }
}

export function restaurantLoginHref(slug: string | null) {
  return slug ? `/r/${encodeURIComponent(slug)}/login` : "/ingresar";
}
