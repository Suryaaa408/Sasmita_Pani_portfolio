import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/adminAuth";
import { cleanItemName, getEditableAdminClient, getEditableItems, hasDuplicateName } from "@/lib/siteContent";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: RouteContext) {
  const authError = await requireAdminAuth();
  if (authError) return authError;

  try {
    const { id } = await params;
    const body = (await request.json()) as { name?: unknown };
    const name = cleanItemName(body.name);
    if (!name) return NextResponse.json({ error: "Skill name cannot be empty." }, { status: 400 });
    const items = await getEditableItems("skills");
    if (!items.some((item) => item.id === id)) return NextResponse.json({ error: "Skill not found." }, { status: 404 });
    if (hasDuplicateName(items, name, id)) return NextResponse.json({ error: "A skill with that name already exists." }, { status: 409 });
    const { data, error } = await getEditableAdminClient().from("skills")
      .update({ name }).eq("id", id).select("id, name, sort_order").maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Skill not found." }, { status: 404 });
    return NextResponse.json(data);
  } catch (error) {
    const duplicate = error instanceof Error && /duplicate|unique/i.test(error.message);
    return NextResponse.json({ error: duplicate ? "A skill with that name already exists." : "Could not update skill." }, { status: duplicate ? 409 : 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const authError = await requireAdminAuth();
  if (authError) return authError;

  try {
    const { id } = await params;
    const { data, error } = await getEditableAdminClient().from("skills").delete().eq("id", id).select("id").maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Skill not found." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not delete skill." }, { status: 500 });
  }
}
