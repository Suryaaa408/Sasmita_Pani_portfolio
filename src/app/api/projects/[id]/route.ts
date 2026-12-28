import { NextResponse } from "next/server";
import type { Project } from "@/data/content";
import { requireAdminAuth } from "@/lib/adminAuth";
import { deleteProject, getProjectById, updateProject } from "@/lib/projects";
import { isAllowedProjectMediaUrl } from "@/lib/projectMedia";
import { findCategoryName } from "@/lib/categories";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
  const { id } = await params;
  const project = await getProjectById(id);

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  return NextResponse.json(project);
}

export async function PUT(request: Request, { params }: RouteContext) {
  const authError = await requireAdminAuth();

  if (authError) {
    return authError;
  }

  try {
    const { id } = await params;
    const body = (await request.json()) as Omit<Project, "id">;
    const category = await findCategoryName(body.category);
    if (!category) return NextResponse.json({ error: "Choose an existing category." }, { status: 400 });
    const mediaUrls = [body.image, ...(body.detailImages ?? [])];
    if (mediaUrls.some((url) => typeof url !== "string" || !isAllowedProjectMediaUrl(url))) {
      return NextResponse.json({ error: "Use allowed HTTPS media hosts and public Supabase Storage URLs. Signed or dashboard Supabase links are not supported." }, { status: 400 });
    }

    const updated: Project = {
      id,
      title: body.title.trim(),
      category,
      image: body.image.trim(),
      alt: body.alt.trim(),
      frame: body.frame || "portrait",
      detailImages: body.detailImages,
      detailFrame: body.detailFrame || "wide",
      writeup: body.writeup.trim(),
      body: body.body ?? null,
      role: body.role?.trim() || null,
      duration: body.duration?.trim() || null,
      skills: body.skills ?? [],
      toolsUsed: body.toolsUsed,
      cropPosition: body.cropPosition ?? "center",
      published: body.published ?? true,
    };
    const saved = await updateProject(id, updated);

    if (!saved) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    return NextResponse.json(saved);
  } catch {
    return NextResponse.json({ error: "Failed to update project." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const authError = await requireAdminAuth();

  if (authError) {
    return authError;
  }

  try {
    const { id } = await params;
    const deleted = await deleteProject(id);

    if (!deleted) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete project." }, { status: 500 });
  }
}
