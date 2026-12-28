import { getProjects, getSupabaseAdmin } from "@/lib/projects";

export type Category = {
  id: string;
  name: string;
  created_at?: string;
};

export async function getCategories(): Promise<Category[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    const projects = await getProjects();
    return [...new Set(projects.map((project) => project.category.trim()).filter(Boolean))]
      .map((name) => ({ id: name.toLowerCase(), name }));
  }

  const { data, error } = await supabase.from("categories").select("id, name, created_at").order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []) as Category[];
}

export async function createCategory(name: string): Promise<Category> {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data, error } = await supabase.from("categories").insert({ name }).select("id, name, created_at").single();
  if (error) throw new Error(error.message);
  return data as Category;
}

export async function deleteCategory(id: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase is not configured.");

  const { data, error } = await supabase.from("categories").delete().eq("id", id).select("id").maybeSingle();
  if (error) throw new Error(error.message);
  return Boolean(data);
}

export async function countProjectsUsingCategory(name: string): Promise<number> {
  const projects = await getProjects({ includeDrafts: true });
  return projects.filter((project) => project.category.trim().toLowerCase() === name.trim().toLowerCase()).length;
}

export async function findCategoryName(name: unknown): Promise<string | undefined> {
  if (typeof name !== "string") return undefined;
  const normalized = name.trim().toLowerCase();
  const categories = await getCategories();
  return categories.find((category) => category.name.trim().toLowerCase() === normalized)?.name;
}

export function normalizeCategoryName(name: unknown): string | null {
  if (typeof name !== "string") return null;
  const trimmed = name.trim();
  if (!trimmed || trimmed.toLowerCase() === "all") return null;
  return trimmed;
}
