import { publicEnv } from "@/shared/config/public-env";

const TIMEOUT_MESSAGE =
  "La conexión está lenta. Revisa que la acción no se haya aplicado antes de reintentar.";

export class ApiError extends Error {
  status: number;
  details: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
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

const QUERY_TIMEOUT_MS = 60_000;
const MUTATION_TIMEOUT_MS = 30_000;
const UPLOAD_TIMEOUT_MS = 120_000;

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

export async function apiRequest<T>(
  path: string,
  { token, body, method = "GET", signal, headers, timeoutMs }: RequestOptions = {}
): Promise<T> {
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
      cache: "no-store",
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

    throw new ApiError(
      "No se pudo conectar con el servidor. Intenta de nuevo.",
      0,
      error
    );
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
    const message =
      typeof payload === "object" && payload !== null && "message" in payload
        ? Array.isArray(payload.message)
          ? payload.message.join(". ")
          : typeof payload.message === "string"
            ? payload.message
            : `Request failed with status ${response.status}`
        : `Request failed with status ${response.status}`;

    throw new ApiError(message, response.status, payload);
  }

  return payload as T;
}
