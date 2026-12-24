import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/adminAuth";
import { getProjectStorageBucket, getSupabaseAdmin, slugify } from "@/lib/projects";

const allowedMimeTypes = new Set([
  "image/jpeg", "image/png", "image/webp", "image/gif",
  "video/mp4", "video/webm", "video/quicktime",
]);
const maxUploadSize = 100 * 1024 * 1024;

function extensionFromName(name: string) {
  const extension = name.split(".").pop()?.toLowerCase();
  return extension && /^[a-z0-9]{1,8}$/.test(extension) ? `.${extension}` : "";
}

export async function POST(request: Request) {
  const authError = await requireAdminAuth();
  if (authError) return authError;

  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "Supabase is not configured." }, { status: 500 });

  try {
    const body = (await request.json()) as { name?: unknown; type?: unknown; size?: unknown; folder?: unknown; kind?: unknown };
    const { name, type, size, folder, kind } = body;
    if (typeof name !== "string" || !name.trim() || typeof type !== "string" || typeof size !== "number") {
      return NextResponse.json({ error: "File name, type, and size are required." }, { status: 400 });
    }
    const isSvgIcon = kind === "icon" && type === "image/svg+xml";
    if (!allowedMimeTypes.has(type) && !isSvgIcon) {
      return NextResponse.json({ error: "Only image and video uploads are supported." }, { status: 400 });
    }
    if (!Number.isFinite(size) || size <= 0 || size > maxUploadSize) {
      return NextResponse.json({ error: "Uploads must be 100 MB or smaller." }, { status: 400 });
    }

    const safeFolder = slugify(typeof folder === "string" ? folder : "projects") || "projects";
    const safeName = slugify(name.replace(/\.[^.]+$/, "")) || "upload";
    const path = `${safeFolder}/${Date.now()}-${crypto.randomUUID()}-${safeName}${extensionFromName(name)}`;
    const bucket = getProjectStorageBucket();
    const { data, error } = await supabase.storage.from(bucket).createSignedUploadUrl(path);
    if (error || !data) {
      return NextResponse.json({ error: error?.message ?? "Could not create an upload URL." }, { status: 500 });
    }

    const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(path);
    return NextResponse.json({ signedUrl: data.signedUrl, token: data.token, path, publicUrl: publicData.publicUrl, contentType: type });
  } catch {
    return NextResponse.json({ error: "Failed to prepare file upload." }, { status: 400 });
  }
}
