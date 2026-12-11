import { API_URL } from "./env";

export type Issue = { path: string; message: string };

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly issues: Issue[] = [],
  ) {
    super(message);
  }
}

type Options = { body?: unknown; token?: string | null; signal?: AbortSignal };

/**
 * Calls the SukiPass API: a GET, or a POST when there is a body. A FormData body goes as a file
 * upload, anything else as JSON. The token goes in the Authorization header, never a cookie. An
 * aborted call throws, even when its response had already started arriving.
 */
export async function api<T>(path: string, { body, token, signal }: Options = {}): Promise<T> {
  const isJson = body !== undefined && !(body instanceof FormData);
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        ...(isJson && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: isJson ? JSON.stringify(body) : (body as FormData | undefined),
      signal,
    });
  } catch {
    throw new ApiError(0, "Can't reach SukiPass. Check the connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  signal?.throwIfAborted();
  if (!res.ok) throw new ApiError(res.status, data.error ?? "Something went wrong", data.issues);
  return data as T;
}

/** Uploads a logo to the API and returns its relative path, such as /uploads/logos/abc.png. */
export async function uploadLogo(file: File, token: string | null): Promise<string> {
  const form = new FormData();
  form.append("logo", file);
  return (await api<{ path: string }>("/uploads/logos", { body: form, token })).path;
}

/** Uploaded files are stored as relative paths such as /uploads/logos/abc.png. */
export const assetUrl = (path: string) => `${API_URL}${path}`;
