/** HTTPS-only external URLs for link posts. */
export function isSafeHttpsUrl(value: string | null | undefined): boolean {
  if (!value || typeof value !== "string") return false;
  const trimmed = value.trim();
  if (trimmed.length > 2048) return false;
  try {
    const url = new URL(trimmed);
    return url.protocol === "https:" && Boolean(url.hostname);
  } catch {
    return false;
  }
}

export function validatePostLinkUrl(url: string | null | undefined): string | null {
  if (!url?.trim()) return "URL is required for link posts";
  if (!isSafeHttpsUrl(url)) return "Link must be a valid HTTPS URL";
  return null;
}
