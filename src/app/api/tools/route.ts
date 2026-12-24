import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/adminAuth";
import { cleanItemName, getEditableAdminClient, getEditableItems, hasDuplicateName, reorderEditableItems } from "@/lib/siteContent";
import { isAllowedToolIconUrl } from "@/lib/projectMedia";

export async function GET() {
  try {
    return NextResponse.json(await getEditableItems("tools"));
  } catch {
    return NextResponse.json({ error: "Could not load tools." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const authError = await requireAdminAuth();
  if (authError) return authError;

  try {
    const body = (await request.json()) as { name?: unknown; icon_url?: unknown };
    const name = cleanItemName(body.name);
    const iconUrl = body.icon_url === null || body.icon_url === "" ? null : body.icon_url;
    if (!name) return NextResponse.json({ error: "Tool name cannot be empty." }, { status: 400 });
    if (iconUrl !== null && (typeof iconUrl !== "string" || !isAllowedToolIconUrl(iconUrl))) {
      return NextResponse.json({ error: "Use a local tool icon or a public Supabase Storage URL." }, { status: 400 });
    }
    const items = await getEditableItems("tools");
    if (hasDuplicateName(items, name)) return NextResponse.json({ error: "A tool with that name already exists." }, { status: 409 });
    const { data, error } = await getEditableAdminClient().from("tools")
      .insert({ name, icon_url: iconUrl, sort_order: Math.max(-1, ...items.map((item) => item.sort_order)) + 1 })
      .select("id, name, icon_url, sort_order").single();
    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    const duplicate = error instanceof Error && /duplicate|unique/i.test(error.message);
    return NextResponse.json({ error: duplicate ? "A tool with that name already exists." : "Could not create tool." }, { status: duplicate ? 409 : 500 });
  }
}

export async function PATCH(request: Request) {
  const authError = await requireAdminAuth();
  if (authError) return authError;

  try {
    const body = (await request.json()) as { ids?: unknown };
    if (!Array.isArray(body.ids) || body.ids.some((id) => typeof id !== "string")) {
      return NextResponse.json({ error: "Provide the complete tool order." }, { status: 400 });
    }
    await reorderEditableItems("tools", body.ids);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not reorder tools." }, { status: 400 });
  }
}
