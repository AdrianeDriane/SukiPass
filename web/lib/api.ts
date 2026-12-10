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

type Options = { body?: unknown; token?: string | null };

/**
 * Calls the SukiPass API: a GET, or a POST when there is a body. The token goes in the
 * Authorization header, never a cookie.
 */
export async function api<T>(path: string, { body, token }: Options = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        ...(body !== undefined && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Can't reach SukiPass. Check the connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? "Something went wrong", data.issues);
  return data as T;
}

/** Uploaded files are stored as relative paths such as /uploads/logos/abc.png. */
export const assetUrl = (path: string) => `${API_URL}${path}`;
