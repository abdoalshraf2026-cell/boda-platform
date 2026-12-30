/** Pure helpers usable from server and client components. */
export function assetUrl(key?: string | null): string {
  if (!key) return "";
  if (key.startsWith("http://") || key.startsWith("https://")) return key;
  // A leading slash means a file that ships with the app in public/.
  if (key.startsWith("/")) return key;
  return `/api/media/${key}`;
}

export function isRemoteAsset(key?: string | null): boolean {
  return Boolean(key && (key.startsWith("http://") || key.startsWith("https://")));
}
