import { promises as fs } from "fs";
import path from "path";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/projects";

export type ToolItem = { id: string; name: string; icon_url: string | null; sort_order: number };
export type SkillItem = { id: string; name: string; sort_order: number };
export type EditableItem = ToolItem | SkillItem;
export type EditableTable = "tools" | "skills";

const fallbackFiles = {
  tools: path.join(process.cwd(), "src/data/tools.json"),
  skills: path.join(process.cwd(), "src/data/skills.json"),
} satisfies Record<EditableTable, string>;

export async function getEditableItems(table: "tools"): Promise<ToolItem[]>;
export async function getEditableItems(table: "skills"): Promise<SkillItem[]>;
export async function getEditableItems(table: EditableTable): Promise<EditableItem[]>;
export async function getEditableItems(table: EditableTable): Promise<EditableItem[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return JSON.parse(await fs.readFile(fallbackFiles[table], "utf-8")) as EditableItem[];
  }

  const { data, error } = await supabase.from(table).select("*").order("sort_order").order("name");
  if (error) throw new Error(error.message);
  return (data ?? []) as EditableItem[];
}

export function cleanItemName(name: unknown): string | null {
  if (typeof name !== "string") return null;
  const value = name.trim();
  return value || null;
}

export function hasDuplicateName(items: EditableItem[], name: string, exceptId?: string) {
  const normalized = name.toLowerCase();
  return items.some((item) => item.id !== exceptId && item.name.trim().toLowerCase() === normalized);
}

export function getEditableAdminClient(): SupabaseClient {
  const client = getSupabaseAdmin();
  if (!client) throw new Error("Supabase is not configured.");
  return client;
}

export async function reorderEditableItems(table: EditableTable, orderedIds: string[]) {
  const supabase = getEditableAdminClient();
  const current = await getEditableItems(table);
  const expected = new Set(current.map((item) => item.id));
  if (orderedIds.length !== expected.size || new Set(orderedIds).size !== expected.size || orderedIds.some((id) => !expected.has(id))) {
    throw new Error("The item order is invalid.");
  }

  const results = await Promise.all(orderedIds.map((id, sort_order) =>
    supabase.from(table).update({ sort_order }).eq("id", id),
  ));
  const failed = results.find((result) => result.error);
  if (failed?.error) throw new Error(failed.error.message);
}
