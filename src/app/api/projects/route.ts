import { NextResponse } from "next/server";
import type { Project } from "@/data/content";
import { requireAdminAuth } from "@/lib/adminAuth";
import { createProject, createProjectId, getProjects } from "@/lib/projects";
import { isAllowedProjectMediaUrl } from "@/lib/projectMedia";
import { findCategoryName } from "@/lib/categories";

export async function GET() {
  const authError = await requireAdminAuth();
  if (authError) return authError;
  const projects = await getProjects({ includeDrafts: true });
  return NextResponse.json(projects);
}

export async function POST(request: Request) {
  const authError = await requireAdminAuth();

  if (authError) {
    return authError;
  }

  try {
    const body = (await request.json()) as Omit<Project, "id"> & { id?: string };
    const category = await findCategoryName(body.category);
    if (!category) return NextResponse.json({ error: "Choose an existing category." }, { status: 400 });
    const projects = await getProjects({ includeDrafts: true });
    const existingIds = projects.map((project) => project.id);
    const id = body.id?.trim() || createProjectId(body.title, existingIds);
    const mediaUrls = [body.image, ...(body.detailImages ?? [])];
    if (mediaUrls.some((url) => typeof url !== "string" || !isAllowedProjectMediaUrl(url))) {
      return NextResponse.json({ error: "Use allowed HTTPS media hosts and public Supabase Storage URLs. Signed or dashboard Supabase links are not supported." }, { status: 400 });
    }

    if (existingIds.includes(id)) {
      return NextResponse.json({ error: "A project with this ID already exists." }, { status: 409 });
    }

    const project: Project = {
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

    const created = await createProject(project);

    return NextResponse.json(created, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create project." }, { status: 500 });
  }
}
