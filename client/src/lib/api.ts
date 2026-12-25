export class ApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api").replace(/\/$/, "");
const inFlightGets = new Map<string, Promise<unknown>>();

export function apiUpload<T>(
  path: string,
  formData: FormData,
  token: string,
  onProgress?: (percentage: number) => void,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${apiBaseUrl}${path}`);
    xhr.timeout = 60_000;
    xhr.setRequestHeader("authorization", `Bearer ${token}`);
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(Math.round((event.loaded / event.total) * 100));
    };
    xhr.onerror = () => reject(new Error("Unable to reach the Saaf Karachi API. Check that the Express server is running."));
    xhr.ontimeout = () => reject(new ApiError("The upload timed out. Check your connection and try again.", 408));
    xhr.onabort = () => reject(new ApiError("The upload was cancelled.", 0));
    xhr.onload = () => {
      let body: Record<string, unknown> = {};
      try { body = JSON.parse(xhr.responseText) as Record<string, unknown>; } catch { /* handled as a generic response */ }
      if (xhr.status < 200 || xhr.status >= 300) {
        reject(new ApiError(typeof body.message === "string" ? body.message : "The request could not be completed", xhr.status));
        return;
      }
      resolve(body as T);
    };
    xhr.send(formData);
  });
}

export function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const key = method === "GET" ? JSON.stringify([path, token ?? ""]) : "";
  if (key) {
    const existing = inFlightGets.get(key);
    if (existing) return existing as Promise<T>;
  }

  const request = performApiRequest<T>(path, options, token);
  if (key) {
    inFlightGets.set(key, request);
    void request.then(
      () => { if (inFlightGets.get(key) === request) inFlightGets.delete(key); },
      () => { if (inFlightGets.get(key) === request) inFlightGets.delete(key); },
    );
  }
  return request;
}

async function performApiRequest<T>(path: string, options: RequestInit, token?: string): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  if (token) headers.set("authorization", `Bearer ${token}`);

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      ...options,
      headers,
      cache: "no-store",
      signal: options.signal ?? AbortSignal.timeout(12_000),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new ApiError("The API request timed out. Check the server and try again.", 408);
    }
    throw new Error("Unable to reach the Saaf Karachi API. Check that the Express server is running.");
  }

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = typeof body.message === "string" ? body.message : "The request could not be completed";
    throw new ApiError(message, response.status);
  }
  return body as T;
}

export async function readableApiError(error: unknown): Promise<string> {
  if (error instanceof ApiError && error.status === 401) return "Your session has expired. Please sign in again.";
  if (error instanceof ApiError && error.status === 408) return error.message;
  if (error instanceof Error && error.message.startsWith("Unable to reach")) return error.message;
  if (error instanceof ApiError) return error.message;
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
