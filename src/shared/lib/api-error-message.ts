import { ApiError } from "@/shared/api/http-client";

export type ApiErrorTranslator = {
  (key: string, values?: Record<string, string | number>): string;
  has(key: string): boolean;
};

type ResolveOptions = {
  credentials?: boolean;
};

const DEFAULT_RETRY_SECONDS = 30;

const FRAMEWORK_MESSAGE =
  /^(cannot (get|post|put|patch|delete)|not found|forbidden|bad request|conflict|unauthorized|unprocessable|internal server|too many|request timeout|payload too large|service unavailable|bad gateway|gateway timeout|request failed|http \d{3})/i;

function isPassThroughMessage(message: string) {
  const text = message.trim();

  return (
    text.length > 0 &&
    text.length <= 280 &&
    !FRAMEWORK_MESSAGE.test(text)
  );
}

function readParams(details: unknown) {
  const params: Record<string, string | number> = {};

  if (typeof details === "object" && details !== null) {
    for (const [key, value] of Object.entries(details)) {
      if (typeof value === "string" || typeof value === "number") {
        params[key] = value;
      }
    }
  }

  return params;
}

export function resolveApiErrorMessage(
  error: unknown,
  t: ApiErrorTranslator,
  locale: string,
  fallback?: string,
  { credentials = false }: ResolveOptions = {},
): string {
  if (!(error instanceof ApiError)) {
    return fallback ?? t("generic");
  }

  const bodySeconds = readParams(error.details).retryAfterSeconds;
  const seconds =
    typeof bodySeconds === "number" && bodySeconds > 0
      ? Math.ceil(bodySeconds)
      : (error.retryAfter ?? DEFAULT_RETRY_SECONDS);
  const minutes = seconds >= 60 ? Math.ceil(seconds / 60) : 0;
  const code = error.code;

  if (code && t.has(`codes.${code}`)) {
    try {
      return t(`codes.${code}`, {
        ...readParams(error.details),
        seconds,
        minutes,
      });
    } catch {
      return fallback ?? t("generic");
    }
  }

  if (error.status === 0) {
    return t("network");
  }

  if (error.status === 401) {
    return credentials ? (fallback ?? t("generic")) : t("sessionExpired");
  }

  if (error.status === 429) {
    return t("rateLimited", { seconds });
  }

  if (error.status >= 500 || error.status < 400) {
    return t("server");
  }

  const body =
    typeof error.details === "object" && error.details !== null
      ? (error.details as { message?: unknown })
      : null;

  if (error.status === 400 && Array.isArray(body?.message)) {
    return t("validation");
  }

  if (
    locale === "es" &&
    typeof body?.message === "string" &&
    isPassThroughMessage(body.message)
  ) {
    return body.message;
  }

  if (error.status === 403) {
    return t("forbidden");
  }

  if (error.status === 404) {
    return fallback ?? t("notFound");
  }

  if (error.status === 409) {
    return fallback ?? t("conflict");
  }

  if (error.status === 413) {
    return t("tooLarge");
  }

  if (error.status === 422) {
    return t("validation");
  }

  return fallback ?? t("generic");
}

let registered: { t: ApiErrorTranslator; locale: string } | null = null;

export function registerApiErrorTranslator(
  t: ApiErrorTranslator,
  locale: string,
) {
  registered = { t, locale };
}

export function apiErrorMessage(
  error: unknown,
  fallback?: string,
  options?: ResolveOptions,
) {
  if (!registered) {
    return fallback ?? "";
  }

  return resolveApiErrorMessage(
    error,
    registered.t,
    registered.locale,
    fallback,
    options,
  );
}
