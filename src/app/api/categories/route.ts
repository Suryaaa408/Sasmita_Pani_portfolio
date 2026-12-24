import { NextResponse } from "next/server";
import { createCategory, getCategories, normalizeCategoryName } from "@/lib/categories";
import { requireAdminAuth } from "@/lib/adminAuth";

export async function GET() {
  try {
    return NextResponse.json(await getCategories());
  } catch {
    return NextResponse.json({ error: "Could not load categories." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const authError = await requireAdminAuth();
  if (authError) return authError;

  try {
    const body = (await request.json()) as { name?: unknown };
    const name = normalizeCategoryName(body.name);
    if (!name) {
      return NextResponse.json({ error: "Enter a category name. The name cannot be 'All'." }, { status: 400 });
    }

    const categories = await getCategories();
    if (categories.some((category) => category.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
      return NextResponse.json({ error: "That category already exists." }, { status: 409 });
    }

    return NextResponse.json(await createCategory(name), { status: 201 });
  } catch (error) {
    const message = error instanceof Error && /duplicate|unique/i.test(error.message)
      ? "That category already exists."
      : "Could not create category.";
    return NextResponse.json({ error: message }, { status: message.startsWith("That") ? 409 : 500 });
  }
}
