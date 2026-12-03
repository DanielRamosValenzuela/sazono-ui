import { publicEnv } from "@/shared/config/public-env";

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

type RequestOptions = {
  token?: string;
  body?: unknown;
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  signal?: AbortSignal;
  headers?: Record<string, string>;
};

const NETWORK_ERROR_MESSAGE =
  "No se pudo conectar con el servidor. Intenta de nuevo.";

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

export async function apiRequest<T>(
  path: string,
  { token, body, method = "GET", signal, headers }: RequestOptions = {}
): Promise<T> {
  const isFormData = body instanceof FormData;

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
      signal,
    });
  } catch (error) {
    throw new ApiError(NETWORK_ERROR_MESSAGE, 0, error);
  }

  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? await response.json()
    : await response.text();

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
