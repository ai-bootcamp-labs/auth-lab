export type ApiError = {
  code: string;
  message: string;
  details?: Record<string, string[]>;
};

export type ApiEnvelope<T> =
  | { success: true; data: T; error?: never }
  | { success: false; data?: never; error: ApiError };

export class ApiRequestError extends Error {
  status: number;
  code: string;
  details?: Record<string, string[]>;

  constructor(status: number, error: ApiError) {
    super(error.message);
    this.status = status;
    this.code = error.code;
    this.details = error.details;
  }
}

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ??
  "/api";

export async function apiFetch<T>(
  path: string,
  init: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const { auth, headers, ...rest } = init;

  const finalHeaders = new Headers(headers);
  finalHeaders.set("Accept", "application/json");
  if (rest.body && !finalHeaders.has("Content-Type")) {
    finalHeaders.set("Content-Type", "application/json");
  }
  if (auth) {
    const token = sessionStorage.getItem("auth_token");
    if (token) finalHeaders.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: finalHeaders,
    });
  } catch {
    throw new ApiRequestError(0, {
      code: "NETWORK_ERROR",
      message: "Could not reach the server. Please check your connection.",
    });
  }

  // 204 / empty body
  if (response.status === 204) {
    return undefined as T;
  }

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await response.json()) as ApiEnvelope<T>;
  } catch {
    // Non-JSON response
  }

  if (!response.ok || !payload || payload.success === false) {
    const error: ApiError = payload && payload.success === false
      ? payload.error
      : {
          code: response.status === 429 ? "RATE_LIMIT_EXCEEDED" : "UNKNOWN_ERROR",
          message:
            response.status === 429
              ? "Too many attempts. Try again in 1 hour."
              : "Something went wrong. Please try again.",
        };
    throw new ApiRequestError(response.status, error);
  }

  return payload.data;
}
