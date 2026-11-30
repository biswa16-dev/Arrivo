const RAW_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "";

export const API_BASE_URL = RAW_BASE.replace(/\/+$/, "");

/**
 * Resolves an API path against NEXT_PUBLIC_API_BASE_URL when deployed
 * separately (Vercel frontend -> Render backend), or relative locally.
 */
export function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return API_BASE_URL ? `${API_BASE_URL}${normalized}` : normalized;
}

/**
 * Fetch wrapper that sends credentials (HTTP-only session cookie) across origins.
 */
export function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(apiUrl(path), {
    ...init,
    credentials: "include",
  });
}
