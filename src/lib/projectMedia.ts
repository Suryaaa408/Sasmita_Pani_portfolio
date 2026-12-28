const allowedExactHosts = new Set(["images.unsplash.com", "picsum.photos"]);

export function isAllowedProjectMediaUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }

  if (url.protocol !== "https:" || url.username || url.password) return false;
  const host = url.hostname.toLowerCase();
  const isSupabaseHost = host.endsWith(".supabase.co") && host.length > ".supabase.co".length;
  if (!allowedExactHosts.has(host) && !isSupabaseHost) return false;

  if (isSupabaseHost) {
    const path = url.pathname.toLowerCase();
    if (host.startsWith("dashboard.")) return false;
    if (/\/storage\/v1\/object\/(sign|authenticated)\//.test(path) || /\/dashboard(?:\/|$)/.test(path)) return false;
    if (url.searchParams.has("token") || url.searchParams.has("download") && url.searchParams.has("token")) return false;
    if (!path.includes("/storage/v1/object/public/")) return false;
  }
  return true;
}

export function isAllowedToolIconUrl(value: string): boolean {
  if (/^\/tools\/[a-zA-Z0-9._-]+$/.test(value) && !value.includes("..")) return true;
  if (!isAllowedProjectMediaUrl(value)) return false;
  try {
    const url = new URL(value);
    return url.hostname.toLowerCase().endsWith(".supabase.co") &&
      url.pathname.toLowerCase().includes("/storage/v1/object/public/");
  } catch {
    return false;
  }
}

export function frameAspectRatio(frame?: string, kind: "cover" | "detail" = "cover") {
  const value = frame ?? (kind === "cover" ? "portrait" : "wide");
  if (value === "original") return "auto";
  const ratios: Record<string, string> = {
    portrait: "4 / 5",
    wide: "16 / 9",
    "4:5": "4 / 5",
    "9:16": "9 / 16",
    "1:1": "1 / 1",
    "3:2": "3 / 2",
    "16:9": "16 / 9",
    "21:9": "21 / 9",
  };
  return ratios[value] ?? (kind === "cover" ? "4 / 5" : "16 / 9");
}
