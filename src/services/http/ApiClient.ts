import type { Paged, Query, RequestOptions } from "@/types/services";
import { ApiError } from "./ApiError";

/* encodes one path segment: seg("EMF-24201"), seg("apparel/t-shirts") → "apparel%2Ft-shirts" */
export const seg = (value: string) => encodeURIComponent(value);

export class ApiClient {
  constructor(private readonly baseUrl = "") {}

  get<T>(path: string, opts?: Omit<RequestOptions, "body">) {
    return this.request<T>("GET", path, opts);
  }
  post<T>(path: string, body?: unknown, opts?: RequestOptions) {
    return this.request<T>("POST", path, { ...opts, body });
  }
  patch<T>(path: string, body?: unknown, opts?: RequestOptions) {
    return this.request<T>("PATCH", path, { ...opts, body });
  }
  put<T>(path: string, body?: unknown, opts?: RequestOptions) {
    return this.request<T>("PUT", path, { ...opts, body });
  }
  delete<T = void>(path: string, body?: unknown, opts?: RequestOptions) {
    return this.request<T>("DELETE", path, { ...opts, body });
  }

  /* { data } → data; 204 → undefined */
  async request<T>(method: string, path: string, opts: RequestOptions = {}): Promise<T> {
    const res = await this.send(method, path, opts);
    if (res.status === 204) return undefined as T;
    const json = await this.readJson<{ data: T }>(res);
    return json.data;
  }

  /* list routes that page: { data, page } */
  async paged<T>(path: string, opts: Omit<RequestOptions, "body"> = {}): Promise<Paged<T>> {
    const res = await this.send("GET", path, opts);
    return this.readJson<Paged<T>>(res);
  }

  /* file responses (CSV export) */
  async download(path: string, opts: Omit<RequestOptions, "body"> = {}): Promise<{ blob: Blob; filename?: string }> {
    const res = await this.send("GET", path, opts);
    const disposition = res.headers.get("content-disposition") ?? "";
    const filename = /filename="?([^";]+)"?/.exec(disposition)?.[1];
    return { blob: await res.blob(), filename };
  }

  private async send(method: string, path: string, { query, body, signal, headers }: RequestOptions): Promise<Response> {
    const hasBody = body !== undefined;
    /* fetch rejects with TypeError/AbortError: ApiError.from (in errorManager) maps both */
    const res = await fetch(this.baseUrl + path + toQueryString(query), {
      method,
      body: hasBody ? JSON.stringify(body) : undefined,
      headers: { Accept: "application/json", ...(hasBody && { "Content-Type": "application/json" }), ...headers },
      credentials: "same-origin", // sends emf_session; the browser adds Origin on writes (CSRF check)
      cache: "no-store",
      signal,
    });
    if (!res.ok) throw await ApiError.fromResponse(res);
    return res;
  }

  private async readJson<T>(res: Response): Promise<T> {
    try {
      return (await res.json()) as T;
    } catch (err) {
      throw new ApiError("BAD_RESPONSE", "The server sent something unexpected. Please try again.", res.status, {}, undefined, err);
    }
  }
}

function toQueryString(query?: Query) {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === "") continue;
    params.set(key, Array.isArray(value) ? value.join(",") : String(value));
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

export const apiClient = new ApiClient();
