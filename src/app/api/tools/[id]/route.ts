import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/adminAuth";
import { cleanItemName, getEditableAdminClient, getEditableItems, hasDuplicateName } from "@/lib/siteContent";
import { isAllowedToolIconUrl } from "@/lib/projectMedia";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  const authError = await requireAdminAuth();
  if (authError) return authError;

  try {
    const { id } = await params;
    const body = (await request.json()) as { name?: unknown; icon_url?: unknown };
    const name = cleanItemName(body.name);
    const iconUrl = body.icon_url === null || body.icon_url === "" ? null : body.icon_url;
    if (!name) return NextResponse.json({ error: "Tool name cannot be empty." }, { status: 400 });
    if (iconUrl !== null && (typeof iconUrl !== "string" || !isAllowedToolIconUrl(iconUrl))) {
      return NextResponse.json({ error: "Use a local tool icon or a public Supabase Storage URL." }, { status: 400 });
    }
    const items = await getEditableItems("tools");
    if (!items.some((item) => item.id === id)) return NextResponse.json({ error: "Tool not found." }, { status: 404 });
    if (hasDuplicateName(items, name, id)) return NextResponse.json({ error: "A tool with that name already exists." }, { status: 409 });
    const { data, error } = await getEditableAdminClient().from("tools")
      .update({ name, icon_url: iconUrl })
      .eq("id", id)
      .select("id, name, icon_url, sort_order").maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Tool not found." }, { status: 404 });
    return NextResponse.json(data);
  } catch (error) {
    const duplicate = error instanceof Error && /duplicate|unique/i.test(error.message);
    return NextResponse.json({ error: duplicate ? "A tool with that name already exists." : "Could not update tool." }, { status: duplicate ? 409 : 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const authError = await requireAdminAuth();
  if (authError) return authError;

  try {
    const { id } = await params;
    const { data, error } = await getEditableAdminClient().from("tools").delete().eq("id", id).select("id").maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Tool not found." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not delete tool." }, { status: 500 });
  }
}
