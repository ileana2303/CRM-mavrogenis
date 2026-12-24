export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type ApiSuccess<T> = { ok: true; data?: T; redirect?: string; message?: string };
export type ApiFailure = { ok: false; error: string };
export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

async function parseJson(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function messageFrom(body: unknown, fallback: string): string {
  if (body && typeof body === "object" && "error" in body && typeof (body as { error: unknown }).error === "string") {
    return (body as { error: string }).error;
  }
  if (body && typeof body === "object" && "ok" in body && (body as ApiFailure).ok === false) {
    return (body as ApiFailure).error;
  }
  return fallback;
}

async function handle<T>(res: Response): Promise<T> {
  const body = await parseJson(res);
  if (res.status === 401) {
    if (typeof window !== "undefined") {
      const next = encodeURIComponent(window.location.pathname + window.location.search);
      window.location.assign(`/login?next=${next}`);
    }
    throw new ApiError("unauthenticated", 401, body);
  }
  if (!res.ok) {
    throw new ApiError(messageFrom(body, res.statusText || `HTTP ${res.status}`), res.status, body);
  }
  return body as T;
}

export async function apiGet<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { ...init, method: "GET", credentials: "include", cache: "no-store" });
  return handle<T>(res);
}

export async function apiPost<T>(path: string, body?: unknown, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    method: "POST",
    credentials: "include",
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...init?.headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return handle<T>(res);
}

export async function apiPatch<T>(path: string, body?: unknown, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    method: "PATCH",
    credentials: "include",
    cache: "no-store",
    headers: { "Content-Type": "application/json", ...init?.headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return handle<T>(res);
}

export async function apiDelete<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { ...init, method: "DELETE", credentials: "include", cache: "no-store" });
  return handle<T>(res);
}

/** Mutation helpers: 422 returns typed failure without throwing. */
export async function apiMutate<T>(path: string, body?: unknown, method: "POST" | "PATCH" | "DELETE" = "POST"): Promise<ApiResponse<T>> {
  try {
    const res =
      method === "PATCH"
        ? await apiPatch<ApiResponse<T>>(path, body)
        : method === "DELETE"
          ? await apiDelete<ApiResponse<T>>(path)
          : await apiPost<ApiResponse<T>>(path, body);
    return res as ApiResponse<T>;
  } catch (e) {
    if (e instanceof ApiError && e.status === 422) {
      const b = e.body as ApiFailure | undefined;
      return { ok: false, error: b?.error ?? e.message };
    }
    throw e;
  }
}