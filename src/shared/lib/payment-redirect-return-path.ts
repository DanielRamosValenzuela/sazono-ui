const RETURN_PATH_STORAGE_KEY = "sazono:payment-redirect:return-path";

export type PaymentRedirectReturnTarget = {
  path: string;
  locale: string | null;
};

export function setPaymentRedirectReturnPath(path: string): void {
  try {
    window.localStorage.setItem(
      RETURN_PATH_STORAGE_KEY,
      JSON.stringify({ path, locale: document.documentElement.lang || null })
    );
  } catch {
    return;
  }
}

export function readPaymentRedirectReturnTarget(): PaymentRedirectReturnTarget | null {
  try {
    const raw = window.localStorage.getItem(RETURN_PATH_STORAGE_KEY);

    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw) as Partial<PaymentRedirectReturnTarget>;

    return typeof parsed.path === "string"
      ? { path: parsed.path, locale: parsed.locale ?? null }
      : null;
  } catch {
    return null;
  }
}
