/** Public path from API e.g. /zenschool/school-log/school-logos/abc */
export const PUBLIC_MEDIA_PREFIX = "/zenschool/";

function getApiOrigin(): string {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api/v1";
  if (typeof window !== "undefined" && !apiUrl.startsWith("http")) {
    return window.location.origin;
  }
  return apiUrl.replace(/\/api\/v1\/?$/, "") || "http://localhost:8000";
}

function apiV1Base(): string {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "/api/v1";
  if (typeof window !== "undefined" && !apiUrl.startsWith("http")) {
    const path = apiUrl.startsWith("/") ? apiUrl : `/${apiUrl}`;
    return `${window.location.origin}${path}`.replace(/\/$/, "");
  }
  return apiUrl.replace(/\/$/, "");
}

/** GET /api/v1/media/file?url=... for <img src> */
export function mediaFileRequestUrl(publicPath: string): string {
  const path = publicPath.startsWith("/") ? publicPath : `/${publicPath}`;
  return `${apiV1Base()}/media/file?url=${encodeURIComponent(path)}`;
}

function legacyMediaAssetUrl(assetId: number): string {
  return `${getApiOrigin()}/api/v1/media/${assetId}/file`;
}

/**
 * Display URL for <img src> — API returns /zenschool/...; fetch via ?url= query.
 */
export function resolveMediaDisplayUrl(
  url: string | null | undefined,
  assetId?: number | null
): string | null {
  if (url) {
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url;
    }
    if (url.startsWith(PUBLIC_MEDIA_PREFIX)) {
      return mediaFileRequestUrl(url);
    }
    if (url.startsWith("/storage/")) {
      return mediaFileRequestUrl(`${PUBLIC_MEDIA_PREFIX}${url.slice("/storage/".length)}`);
    }
    const match = url.match(/\/api\/v1\/media\/(\d+)\/file/);
    if (match) {
      return legacyMediaAssetUrl(Number(match[1]));
    }
    if (url.startsWith("/api/v1/")) {
      return `${getApiOrigin()}${url}`;
    }
  }
  if (assetId) {
    return legacyMediaAssetUrl(assetId);
  }
  return null;
}

export type MediaUploadItem = {
  id: number;
  url: string;
  object_key?: string;
};

export type MediaUploadResult = { items: MediaUploadItem[] };

/**
 * POST /media/ — ใช้ axios ตัวเดียวกับ API อื่น (ส่ง Authorization + refresh token อัตโนมัติ)
 * ต้องมี trailing slash ป้องกัน 307 redirect ที่ทำให้ Bearer หลุด
 */
export async function uploadMedia(form: FormData): Promise<{ data: MediaUploadResult }> {
  const { default: api } = await import("./api");
  return api.post<MediaUploadResult>("/media/", form);
}
