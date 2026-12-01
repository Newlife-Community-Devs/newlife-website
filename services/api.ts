import { API_BASE_URL } from "@/constants";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const request = async <T>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    cache: "no-store",
    ...init,
    headers: {
      accept: "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    throw new ApiError(
      response.status,
      `Request failed (${response.status}): ${path}`,
    );
  }

  // 204 No Content and other empty bodies cannot be parsed as JSON.
  const text = await response.text();
  return (text ? (JSON.parse(text) as T) : (undefined as T));
};

export const apiFetch = <T>(path: string, init?: RequestInit) =>
  request<T>(path, init);

export const adminFetch = <T>(
  path: string,
  token: string,
  init?: RequestInit,
) =>
  request<T>(path, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

export interface PagedParams {
  page?: number;
  pageSize?: number;
  search?: string;
}

export const buildQuery = (params: Record<string, string | number | boolean | undefined | null>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  });
  const query = search.toString();
  return query ? `?${query}` : "";
};
