import { publicEnv } from "@/shared/config/public-env";
import { trackRequest } from "@/shared/lib/slow-requests";
import { isViewAsTab, VIEW_AS_END_PATH } from "@/shared/lib/view-as";

const VIEW_AS_READ_ONLY_MESSAGE =
  "La vista de soporte es de solo lectura. No se puede modificar nada desde aquí.";

const TIMEOUT_MESSAGE =
  "La conexión está lenta. Revisa que la acción no se haya aplicado antes de reintentar.";

export class ApiError extends Error {
  status: number;
  details: unknown;
  retryAfter: number | null;

  constructor(
    message: string,
    status: number,
    details?: unknown,
    retryAfter: number | null = null
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
    this.retryAfter = retryAfter;
  }

  get code(): string | null {
    if (
      typeof this.details === "object" &&
      this.details !== null &&
      "code" in this.details &&
      typeof this.details.code === "string"
    ) {
      return this.details.code;
    }

    return this.status === 0 ? "NETWORK_ERROR" : null;
  }
}

export function viewAsReadOnlyError() {
  return new ApiError(VIEW_AS_READ_ONLY_MESSAGE, 403, {
    code: "IMPERSONATION_READ_ONLY",
  });
}

export function isApiTimeout(error: unknown) {
  return (
    error instanceof ApiError &&
    error.status === 0 &&
    typeof error.details === "object" &&
    error.details !== null &&
    "timeout" in error.details
  );
}

type RequestOptions = {
  token?: string;
  body?: unknown;
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  signal?: AbortSignal;
  headers?: Record<string, string>;
  timeoutMs?: number;
};

const NETWORK_ERROR_MESSAGE =
  "No se pudo conectar con el servidor. Intenta de nuevo.";

const QUERY_TIMEOUT_MS = 60_000;
const MUTATION_TIMEOUT_MS = 30_000;
const UPLOAD_TIMEOUT_MS = 120_000;

function readRetryAfter(response: Response) {
  const seconds = Number(response.headers.get("retry-after"));

  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : null;
}

function readErrorMessage(payload: unknown, status: number) {
  if (typeof payload === "object" && payload !== null && "message" in payload) {
    if (Array.isArray(payload.message)) {
      return payload.message.join(". ");
    }

    if (typeof payload.message === "string") {
      return payload.message;
    }
  }

  return `Request failed with status ${status}`;
}

export async function fetchOk(input: string, init?: RequestInit) {
  let response: Response;

  try {
    response = await fetch(input, init);
  } catch (error) {
    throw new ApiError(NETWORK_ERROR_MESSAGE, 0, error);
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => null);

    throw new ApiError(
      readErrorMessage(payload, response.status),
      response.status,
      payload,
      readRetryAfter(response)
    );
  }

  return response;
}

function resolveTimeoutMs(
  timeoutMs: number | undefined,
  method: string,
  isFormData: boolean
) {
  if (timeoutMs !== undefined) {
    return timeoutMs;
  }

  if (isFormData) {
    return UPLOAD_TIMEOUT_MS;
  }

  return method === "GET" ? QUERY_TIMEOUT_MS : MUTATION_TIMEOUT_MS;
}

type UnauthorizedHandler = (
  failedToken: string,
  error: ApiError
) => Promise<string | null>;

let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null) {
  unauthorizedHandler = handler;
}

const SESSION_RENEWED_MESSAGE =
  "Tu sesión se renovó. Vuelve a intentar la acción.";

function isReplayable({ method = "GET", headers }: RequestOptions) {
  return (
    method === "GET" ||
    Object.keys(headers ?? {}).some(
      (name) => name.toLowerCase() === "idempotency-key"
    )
  );
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  try {
    return await sendRequest<T>(path, options);
  } catch (error) {
    const { token } = options;

    if (
      !(error instanceof ApiError) ||
      error.status !== 401 ||
      !token ||
      !unauthorizedHandler ||
      path.startsWith("/auth/")
    ) {
      throw error;
    }

    const renewedToken = await unauthorizedHandler(token, error);

    if (!renewedToken) {
      throw error;
    }

    if (!isReplayable(options)) {
      throw new ApiError(SESSION_RENEWED_MESSAGE, 401, {
        code: "SESSION_RENEWED",
      });
    }

    return sendRequest<T>(path, { ...options, token: renewedToken });
  }
}

export async function apiDownload(path: string, token: string) {
  const send = (accessToken: string) =>
    fetchOk(`${publicEnv.apiBaseUrl}${path}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    });

  try {
    return await (await send(token)).blob();
  } catch (error) {
    if (
      !(error instanceof ApiError) ||
      error.status !== 401 ||
      !unauthorizedHandler
    ) {
      throw error;
    }

    const renewedToken = await unauthorizedHandler(token, error);

    if (!renewedToken) {
      throw error;
    }

    return (await send(renewedToken)).blob();
  }
}

async function sendRequest<T>(
  path: string,
  options: RequestOptions
): Promise<T> {
  const untrack =
    options.timeoutMs === undefined && !(options.body instanceof FormData)
      ? trackRequest()
      : null;

  try {
    return await performRequest<T>(path, options);
  } finally {
    untrack?.();
  }
}

async function performRequest<T>(
  path: string,
  { token, body, method = "GET", signal, headers, timeoutMs }: RequestOptions
): Promise<T> {
  if (method !== "GET" && path !== VIEW_AS_END_PATH && isViewAsTab()) {
    throw viewAsReadOnlyError();
  }

  const isFormData = body instanceof FormData;
  const controller = new AbortController();
  const limitMs = resolveTimeoutMs(timeoutMs, method, isFormData);
  let timedOut = false;
  const timer =
    limitMs > 0
      ? setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, limitMs)
      : null;
  const forwardAbort = () => controller.abort();

  if (signal?.aborted) {
    controller.abort();
  } else {
    signal?.addEventListener("abort", forwardAbort, { once: true });
  }

  let response: Response;

  try {
    response = await fetch(`${publicEnv.apiBaseUrl}${path}`, {
      method,
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      ...(body ? { body: isFormData ? body : JSON.stringify(body) } : {}),
      cache: method === "GET" ? "no-cache" : "no-store",
      signal: controller.signal,
    });
  } catch (error) {
    if (timer) {
      clearTimeout(timer);
    }
    signal?.removeEventListener("abort", forwardAbort);

    if (timedOut && !signal?.aborted) {
      throw new ApiError(TIMEOUT_MESSAGE, 0, { timeout: true });
    }

    throw new ApiError(NETWORK_ERROR_MESSAGE, 0, error);
  }

  let payload: unknown;

  try {
    const contentType = response.headers.get("content-type") ?? "";
    payload = contentType.includes("application/json")
      ? await response.json()
      : await response.text();
  } catch (error) {
    if (timedOut && !signal?.aborted) {
      throw new ApiError(TIMEOUT_MESSAGE, 0, { timeout: true });
    }

    throw error;
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
    signal?.removeEventListener("abort", forwardAbort);
  }

  if (!response.ok) {
    throw new ApiError(
      readErrorMessage(payload, response.status),
      response.status,
      payload,
      readRetryAfter(response)
    );
  }

  return payload as T;
}
