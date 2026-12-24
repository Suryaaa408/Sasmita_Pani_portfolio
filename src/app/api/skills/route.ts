import { NextResponse } from "next/server";
import { requireAdminAuth } from "@/lib/adminAuth";
import { cleanItemName, getEditableAdminClient, getEditableItems, hasDuplicateName, reorderEditableItems } from "@/lib/siteContent";

export async function GET() {
  try {
    return NextResponse.json(await getEditableItems("skills"));
  } catch {
    return NextResponse.json({ error: "Could not load skills." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const authError = await requireAdminAuth();
  if (authError) return authError;

  try {
    const body = (await request.json()) as { name?: unknown };
    const name = cleanItemName(body.name);
    if (!name) return NextResponse.json({ error: "Skill name cannot be empty." }, { status: 400 });
    const items = await getEditableItems("skills");
    if (hasDuplicateName(items, name)) return NextResponse.json({ error: "A skill with that name already exists." }, { status: 409 });
    const { data, error } = await getEditableAdminClient().from("skills")
      .insert({ name, sort_order: Math.max(-1, ...items.map((item) => item.sort_order)) + 1 }).select("id, name, sort_order").single();
    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    const duplicate = error instanceof Error && /duplicate|unique/i.test(error.message);
    return NextResponse.json({ error: duplicate ? "A skill with that name already exists." : "Could not create skill." }, { status: duplicate ? 409 : 500 });
  }
}

export async function PATCH(request: Request) {
  const authError = await requireAdminAuth();
  if (authError) return authError;

  try {
    const body = (await request.json()) as { ids?: unknown };
    if (!Array.isArray(body.ids) || body.ids.some((id) => typeof id !== "string")) {
      return NextResponse.json({ error: "Provide the complete skill order." }, { status: 400 });
    }
    await reorderEditableItems("skills", body.ids);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not reorder skills." }, { status: 400 });
  }
}
