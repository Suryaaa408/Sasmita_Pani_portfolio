import { NextResponse } from "next/server";
import { countProjectsUsingCategory, deleteCategory, getCategories } from "@/lib/categories";
import { requireAdminAuth } from "@/lib/adminAuth";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, { params }: RouteContext) {
  const authError = await requireAdminAuth();
  if (authError) return authError;

  try {
    const { id } = await params;
    const category = (await getCategories()).find((item) => item.id === id);
    if (!category) return NextResponse.json({ error: "Category not found." }, { status: 404 });

    const usageCount = await countProjectsUsingCategory(category.name);
    if (usageCount > 0) {
      return NextResponse.json({
        error: `This category is used by ${usageCount} project${usageCount === 1 ? "" : "s"}. Reassign ${usageCount === 1 ? "it" : "them"} before deleting.`,
        usageCount,
      }, { status: 409 });
    }

    if (!(await deleteCategory(id))) return NextResponse.json({ error: "Category not found." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Could not delete category." }, { status: 500 });
  }
}
