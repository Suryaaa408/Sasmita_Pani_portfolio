import { promises as fs } from "fs";
import path from "path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Project } from "@/data/content";

const projectsFile = path.join(process.cwd(), "src/data/projects.json");
const projectsTable = "projects";

type ProjectRow = {
  id: string;
  title: string;
  category: Project["category"];
  image: string;
  alt: string;
  frame?: string | null;
  detail_images: string[] | null;
  detail_frame?: string | null;
  writeup: string;
  body?: Record<string, unknown> | null;
  role?: string | null;
  duration?: string | null;
  skills?: string[] | null;
  tools_used: string[] | null;
  crop_position?: "top" | "center" | "bottom" | null;
  is_published?: boolean | null;
  created_at?: string;
};

let supabaseAdmin: SupabaseClient | null | undefined;

export function getSupabaseAdmin() {
  if (supabaseAdmin !== undefined) {
    return supabaseAdmin;
  }

  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  supabaseAdmin =
    supabaseUrl && supabaseServiceRoleKey
      ? createClient(supabaseUrl, supabaseServiceRoleKey, {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
          },
        })
      : null;

  return supabaseAdmin;
}

export function getProjectStorageBucket() {
  return process.env.SUPABASE_STORAGE_BUCKET ?? "project-media";
}

function rowToProject(row: ProjectRow): Project {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    image: row.image,
    alt: row.alt,
    frame: row.frame ?? "portrait",
    detailImages: row.detail_images ?? [],
    detailFrame: row.detail_frame ?? "wide",
    writeup: row.writeup,
    body: row.body ?? null,
    role: row.role ?? null,
    duration: row.duration ?? null,
    skills: row.skills ?? [],
    toolsUsed: row.tools_used ?? [],
    cropPosition: row.crop_position ?? "center",
    published: row.is_published ?? true,
  };
}

function projectToRow(project: Project): ProjectRow {
  return {
    id: project.id,
    title: project.title,
    category: project.category,
    image: project.image,
    alt: project.alt,
    frame: project.frame ?? "portrait",
    detail_images: project.detailImages,
    detail_frame: project.detailFrame ?? "wide",
    writeup: project.writeup,
    body: project.body ?? null,
    role: project.role ?? null,
    duration: project.duration ?? null,
    skills: project.skills ?? [],
    tools_used: project.toolsUsed,
    crop_position: project.cropPosition ?? "center",
    is_published: project.published ?? true,
  };
}

export function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export async function getProjects(options: { includeDrafts?: boolean } = {}): Promise<Project[]> {
  const supabase = getSupabaseAdmin();

  if (supabase) {
    let query = supabase
      .from(projectsTable)
      .select("*")
      .order("created_at", { ascending: false });
    if (!options.includeDrafts) query = query.eq("is_published", true);
    const { data, error } = await query;

    if (error) {
      throw new Error(error.message);
    }

    return (data as ProjectRow[]).map(rowToProject);
  }

  const data = await fs.readFile(projectsFile, "utf-8");
  const projects = JSON.parse(data) as Project[];
  return options.includeDrafts ? projects : projects.filter((project) => project.published !== false);
}

export async function saveProjects(projects: Project[]): Promise<void> {
  await fs.writeFile(projectsFile, `${JSON.stringify(projects, null, 2)}\n`, "utf-8");
}

export async function getProjectById(id: string, options: { includeDrafts?: boolean } = {}): Promise<Project | undefined> {
  const supabase = getSupabaseAdmin();

  if (supabase) {
    let query = supabase.from(projectsTable).select("*").eq("id", id);
    if (!options.includeDrafts) query = query.eq("is_published", true);
    const { data, error } = await query.maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    return data ? rowToProject(data as ProjectRow) : undefined;
  }

  const projects = await getProjects({ includeDrafts: options.includeDrafts });
  return projects.find((project) => project.id === id);
}

export async function createProject(project: Project): Promise<Project> {
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { data, error } = await supabase.from(projectsTable).insert(projectToRow(project)).select("*").single();

    if (error) {
      throw new Error(error.message);
    }

    return rowToProject(data as ProjectRow);
  }

  const projects = await getProjects({ includeDrafts: true });
  projects.unshift(project);
  await saveProjects(projects);
  return project;
}

export async function updateProject(id: string, project: Project): Promise<Project | undefined> {
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const { data, error } = await supabase
      .from(projectsTable)
      .update(projectToRow(project))
      .eq("id", id)
      .select("*")
      .maybeSingle();

    if (error) {
      throw new Error(error.message);
    }

    return data ? rowToProject(data as ProjectRow) : undefined;
  }

  const projects = await getProjects({ includeDrafts: true });
  const index = projects.findIndex((item) => item.id === id);

  if (index === -1) {
    return undefined;
  }

  projects[index] = project;
  await saveProjects(projects);
  return project;
}

export async function deleteProject(id: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();

  if (supabase) {
    const existing = await getProjectById(id, { includeDrafts: true });

    if (!existing) {
      return false;
    }

    const { error } = await supabase.from(projectsTable).delete().eq("id", id);

    if (error) {
      throw new Error(error.message);
    }

    await removeUnusedProjectFiles(existing);
    return true;
  }

  const projects = await getProjects({ includeDrafts: true });
  const nextProjects = projects.filter((item) => item.id !== id);

  if (nextProjects.length === projects.length) {
    return false;
  }

  await saveProjects(nextProjects);
  await removeUnusedProjectFiles(projects.find((item) => item.id === id)!, nextProjects);
  return true;
}

function storagePathFromUrl(url: string): string | null {
  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) return null;

  try {
    const parsed = new URL(url);
    const base = new URL(supabaseUrl);
    if (parsed.origin !== base.origin) return null;
    const prefix = `/storage/v1/object/public/${getProjectStorageBucket()}/`;
    if (!parsed.pathname.startsWith(prefix)) return null;
    return decodeURIComponent(parsed.pathname.slice(prefix.length));
  } catch {
    return null;
  }
}

async function removeUnusedProjectFiles(deleted: Project, remaining?: Project[]) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return;
  const candidates = [...new Set([deleted.image, ...deleted.detailImages].map(storagePathFromUrl).filter((path): path is string => Boolean(path)))];
  if (!candidates.length) return;
  const projects = remaining ?? await getProjects({ includeDrafts: true });
  const stillUsed = new Set(
    projects.flatMap((project) => [project.image, ...project.detailImages]).map(storagePathFromUrl).filter((path): path is string => Boolean(path)),
  );
  const unused = candidates.filter((path) => !stillUsed.has(path));
  if (!unused.length) return;
  const { error } = await supabase.storage.from(getProjectStorageBucket()).remove(unused);
  if (error) throw new Error(error.message);
}

export function createProjectId(title: string, existingIds: string[]): string {
  const base = slugify(title) || "project";
  let id = base;
  let counter = 2;

  while (existingIds.includes(id)) {
    id = `${base}-${counter}`;
    counter += 1;
  }

  return id;
}
