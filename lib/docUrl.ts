/**
 * Resolves any stored Cloudflare R2 URL (including legacy private *.r2.cloudflarestorage.com URLs)
 * to our authenticated streaming proxy (/api/r2/file?key=...) so browsers can view/download
 * documents without hitting Authorization XML errors.
 */
export function resolveDocUrl(rawUrl?: string, download = false): string {
  if (!rawUrl) return "";
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";

  let finalUrl = trimmed;

  if (trimmed.includes("r2.cloudflarestorage.com")) {
    try {
      const parsed = new URL(trimmed);
      let objectKey = parsed.pathname.replace(/^\/+/, "");
      // Handle path-style endpoints (e.g. account.r2.cloudflarestorage.com/bucket/key)
      const hostParts = parsed.hostname.split(".");
      if (hostParts.length === 4 && objectKey.includes("/")) {
        // bucket is in path
        objectKey = objectKey.substring(objectKey.indexOf("/") + 1);
      }
      if (objectKey) {
        finalUrl = `/api/r2/file?key=${encodeURIComponent(decodeURIComponent(objectKey))}`;
      }
    } catch {
      // leave trimmed as-is if URL parsing fails
    }
  }

  if (download && !finalUrl.includes("download=1")) {
    finalUrl += `${finalUrl.includes("?") ? "&" : "?"}download=1`;
  }

  return finalUrl;
}
