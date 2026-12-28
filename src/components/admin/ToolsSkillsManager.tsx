"use client";

import Image from "next/image";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, Save, Trash2, Upload, X } from "lucide-react";
import type { SkillItem, ToolItem } from "@/lib/siteContent";

async function responseData<T>(response: Response): Promise<T> {
  const data = (await response.json()) as T & { error?: string };
  if (!response.ok) throw new Error(data.error ?? "The request could not be completed.");
  return data;
}

async function uploadToolIcon(file: File) {
  const response = await fetch("/api/projects/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: file.name, type: file.type, size: file.size, folder: "tools", kind: "icon" }),
  });
  const data = await responseData<{ signedUrl: string; publicUrl: string }>(response);
  const formData = new FormData();
  formData.append("cacheControl", "3600");
  formData.append("", file);
  const uploadResponse = await fetch(data.signedUrl, {
    method: "PUT",
    headers: { "x-upsert": "false" },
    body: formData,
  });
  if (!uploadResponse.ok) {
    let detail = "Storage rejected the icon upload.";
    try {
      const body = (await uploadResponse.json()) as { message?: string; error?: string };
      detail = body.message ?? body.error ?? detail;
    } catch {
      // Use the generic storage response when the body is not JSON.
    }
    throw new Error(detail);
  }
  return data.publicUrl;
}

function IconPreview({ name, iconUrl }: { name: string; iconUrl?: string | null }) {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-maroon/15 bg-cream">
      {iconUrl ? (
        <Image src={iconUrl} alt="" width={28} height={28} unoptimized className="h-7 w-7 object-contain" />
      ) : (
        <span className="text-sm font-bold text-maroon" aria-hidden>{name.trim().slice(0, 1).toUpperCase()}</span>
      )}
    </span>
  );
}

export default function ToolsSkillsManager() {
  const [tools, setTools] = useState<ToolItem[]>([]);
  const [skills, setSkills] = useState<SkillItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [newToolName, setNewToolName] = useState("");
  const [newToolIcon, setNewToolIcon] = useState("");
  const [newSkillName, setNewSkillName] = useState("");
  const [editingToolId, setEditingToolId] = useState<string | null>(null);
  const [editingToolName, setEditingToolName] = useState("");
  const [editingToolIcon, setEditingToolIcon] = useState("");
  const [editingSkillId, setEditingSkillId] = useState<string | null>(null);
  const [editingSkillName, setEditingSkillName] = useState("");

  const refresh = async () => {
    setLoading(true);
    try {
      const [toolsResponse, skillsResponse] = await Promise.all([fetch("/api/tools"), fetch("/api/skills")]);
      const [toolData, skillData] = await Promise.all([
        responseData<ToolItem[]>(toolsResponse),
        responseData<SkillItem[]>(skillsResponse),
      ]);
      setTools(toolData);
      setSkills(skillData);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load tools and skills.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const handleIconUpload = async (event: ChangeEvent<HTMLInputElement>, forEdit = false) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError(null);
    setMessage(null);
    setBusy(true);
    try {
      const url = await uploadToolIcon(file);
      if (forEdit) setEditingToolIcon(url);
      else setNewToolIcon(url);
      setMessage("Icon uploaded.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Could not upload icon.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  };

  const addTool = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newToolName.trim();
    if (!name) return setError("Tool name cannot be empty.");
    if (tools.some((tool) => tool.name.trim().toLowerCase() === name.toLowerCase())) return setError("A tool with that name already exists.");
    setBusy(true); setError(null); setMessage(null);
    try {
      const tool = await responseData<ToolItem>(await fetch("/api/tools", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, icon_url: newToolIcon.trim() || null }),
      }));
      setTools((current) => [...current, tool]);
      setNewToolName(""); setNewToolIcon(""); setMessage("Tool added.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not add tool.");
    } finally { setBusy(false); }
  };

  const addSkill = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = newSkillName.trim();
    if (!name) return setError("Skill name cannot be empty.");
    if (skills.some((skill) => skill.name.trim().toLowerCase() === name.toLowerCase())) return setError("A skill with that name already exists.");
    setBusy(true); setError(null); setMessage(null);
    try {
      const skill = await responseData<SkillItem>(await fetch("/api/skills", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }),
      }));
      setSkills((current) => [...current, skill]); setNewSkillName(""); setMessage("Skill added.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not add skill.");
    } finally { setBusy(false); }
  };

  const saveTool = async (tool: ToolItem) => {
    const name = editingToolName.trim();
    if (!name) return setError("Tool name cannot be empty.");
    if (tools.some((item) => item.id !== tool.id && item.name.trim().toLowerCase() === name.toLowerCase())) return setError("A tool with that name already exists.");
    setBusy(true); setError(null); setMessage(null);
    try {
      const updated = await responseData<ToolItem>(await fetch(`/api/tools/${tool.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, icon_url: editingToolIcon.trim() || null }),
      }));
      setTools((current) => current.map((item) => item.id === updated.id ? updated : item)); setEditingToolId(null); setMessage("Tool updated.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not update tool.");
    } finally { setBusy(false); }
  };

  const saveSkill = async (skill: SkillItem) => {
    const name = editingSkillName.trim();
    if (!name) return setError("Skill name cannot be empty.");
    if (skills.some((item) => item.id !== skill.id && item.name.trim().toLowerCase() === name.toLowerCase())) return setError("A skill with that name already exists.");
    setBusy(true); setError(null); setMessage(null);
    try {
      const updated = await responseData<SkillItem>(await fetch(`/api/skills/${skill.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }),
      }));
      setSkills((current) => current.map((item) => item.id === updated.id ? updated : item)); setEditingSkillId(null); setMessage("Skill updated.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not update skill.");
    } finally { setBusy(false); }
  };

  const deleteItem = async (kind: "tools" | "skills", id: string, name: string) => {
    if (!window.confirm(`Delete ${kind === "tools" ? "tool" : "skill"} “${name}”?`)) return;
    setBusy(true); setError(null); setMessage(null);
    try {
      await responseData<{ success: true }>(await fetch(`/api/${kind}/${id}`, { method: "DELETE" }));
      if (kind === "tools") setTools((current) => current.filter((tool) => tool.id !== id));
      else setSkills((current) => current.filter((skill) => skill.id !== id));
      setMessage(`${kind === "tools" ? "Tool" : "Skill"} deleted.`);
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : `Could not delete ${kind === "tools" ? "tool" : "skill"}.`);
    } finally { setBusy(false); }
  };

  const moveItem = async (kind: "tools" | "skills", index: number, direction: -1 | 1) => {
    const currentIds = kind === "tools" ? tools.map((item) => item.id) : skills.map((item) => item.id);
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= currentIds.length) return;
    const orderedIds = [...currentIds];
    [orderedIds[index], orderedIds[targetIndex]] = [orderedIds[targetIndex], orderedIds[index]];
    setBusy(true); setError(null); setMessage(null);
    try {
      await responseData<{ success: true }>(await fetch(`/api/${kind}`, {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: orderedIds }),
      }));
      if (kind === "tools") {
        const reordered = [...tools];
        [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
        setTools(reordered.map((tool, sort_order) => ({ ...tool, sort_order })));
      } else {
        const reordered = [...skills];
        [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
        setSkills(reordered.map((skill, sort_order) => ({ ...skill, sort_order })));
      }
    } catch (moveError) {
      setError(moveError instanceof Error ? moveError.message : `Could not reorder ${kind}.`);
    } finally { setBusy(false); }
  };

  return (
    <section className="mb-10 border border-maroon/12 bg-cream p-5 sm:p-6">
      <div className="mb-5">
        <p className="label-caps">Landing page content</p>
        <h2 className="mt-2 text-xl font-semibold text-ink">Tools &amp; Skills</h2>
      </div>

      {error && <p role="alert" className="mb-4 text-sm font-medium text-red-700">{error}</p>}
      {message && <p role="status" className="mb-4 text-sm font-medium text-maroon">{message}</p>}
      {loading ? <p className="text-sm text-muted">Loading tools and skills...</p> : (
        <div className="grid grid-cols-1 gap-10">
          <div>
            <h3 className="label-caps">Tools</h3>
            <form className="mt-4 space-y-3 border border-maroon/10 bg-beige p-4" onSubmit={addTool}>
              <input value={newToolName} onChange={(event) => setNewToolName(event.target.value)} placeholder="Tool name" aria-label="New tool name" className="w-full border border-maroon/18 bg-cream px-3 py-2.5 text-sm outline-none focus:border-maroon" />
              <div className="flex items-center gap-3">
                <IconPreview name={newToolName || "?"} iconUrl={newToolIcon || null} />
                <input value={newToolIcon} onChange={(event) => setNewToolIcon(event.target.value)} placeholder="Public Supabase icon URL (optional)" aria-label="Tool icon URL" className="min-w-0 flex-1 border border-maroon/18 bg-cream px-3 py-2.5 text-sm outline-none focus:border-maroon" />
              </div>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex cursor-pointer items-center gap-2 border border-maroon/18 px-3 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-maroon hover:border-maroon">
                  <Upload size={13} aria-hidden /> Upload icon
                  <input type="file" accept="image/*,.svg,image/svg+xml" disabled={busy} onChange={(event) => void handleIconUpload(event)} className="sr-only" />
                </label>
                <button type="submit" disabled={busy} className="inline-flex items-center gap-2 border border-maroon bg-maroon px-4 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-cream disabled:opacity-50"><Plus size={13} aria-hidden /> Add tool</button>
              </div>
            </form>
            <ul className="mt-4 space-y-2">
              {tools.map((tool, index) => (
                <li key={tool.id} className="border border-maroon/12 bg-beige p-3">
                  {editingToolId === tool.id ? (
                    <div className="space-y-3">
                      <input value={editingToolName} onChange={(event) => setEditingToolName(event.target.value)} aria-label="Edit tool name" className="w-full border border-maroon/18 bg-cream px-3 py-2 text-sm outline-none focus:border-maroon" />
                      <div className="flex items-center gap-3"><IconPreview name={editingToolName} iconUrl={editingToolIcon || null} /><input value={editingToolIcon} onChange={(event) => setEditingToolIcon(event.target.value)} placeholder="Public Supabase icon URL (optional)" aria-label="Edit tool icon URL" className="min-w-0 flex-1 border border-maroon/18 bg-cream px-3 py-2 text-sm outline-none focus:border-maroon" /></div>
                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-2 border border-maroon/18 px-3 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-maroon"><Upload size={13} aria-hidden /> Upload icon<input type="file" accept="image/*,.svg,image/svg+xml" disabled={busy} onChange={(event) => void handleIconUpload(event, true)} className="sr-only" /></label>
                        <button type="button" disabled={busy} onClick={() => void saveTool(tool)} className="inline-flex items-center gap-1 border border-maroon bg-maroon px-3 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-cream disabled:opacity-50"><Save size={12} aria-hidden /> Save</button>
                        <button type="button" onClick={() => setEditingToolId(null)} className="inline-flex items-center gap-1 border border-maroon/18 px-3 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-maroon"><X size={12} aria-hidden /> Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3">
                      <IconPreview name={tool.name} iconUrl={tool.icon_url} />
                      <span className="min-w-0 flex-1 basis-[calc(100%-4rem)] break-words text-sm font-semibold text-ink sm:basis-auto">{tool.name}</span>
                      <div className="ml-auto flex shrink-0 items-center gap-1">
                        <button type="button" title="Move up" aria-label={`Move ${tool.name} up`} disabled={busy || index === 0} onClick={() => void moveItem("tools", index, -1)} className="p-1.5 text-maroon disabled:opacity-30"><ArrowUp size={15} aria-hidden /></button>
                        <button type="button" title="Move down" aria-label={`Move ${tool.name} down`} disabled={busy || index === tools.length - 1} onClick={() => void moveItem("tools", index, 1)} className="p-1.5 text-maroon disabled:opacity-30"><ArrowDown size={15} aria-hidden /></button>
                        <button type="button" title="Edit tool" aria-label={`Edit ${tool.name}`} disabled={busy} onClick={() => { setEditingToolId(tool.id); setEditingToolName(tool.name); setEditingToolIcon(tool.icon_url ?? ""); }} className="p-1.5 text-maroon disabled:opacity-30"><Pencil size={15} aria-hidden /></button>
                        <button type="button" title="Delete tool" aria-label={`Delete ${tool.name}`} disabled={busy} onClick={() => void deleteItem("tools", tool.id, tool.name)} className="p-1.5 text-red-700 disabled:opacity-30"><Trash2 size={15} aria-hidden /></button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="label-caps">Skills</h3>
            <form className="mt-4 flex gap-2 border border-maroon/10 bg-beige p-4" onSubmit={addSkill}>
              <input value={newSkillName} onChange={(event) => setNewSkillName(event.target.value)} placeholder="Skill name" aria-label="New skill name" className="min-w-0 flex-1 border border-maroon/18 bg-cream px-3 py-2.5 text-sm outline-none focus:border-maroon" />
              <button type="submit" disabled={busy} className="inline-flex shrink-0 items-center gap-2 border border-maroon bg-maroon px-4 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-cream disabled:opacity-50"><Plus size={13} aria-hidden /> Add</button>
            </form>
            <ul className="mt-4 space-y-2">
              {skills.map((skill, index) => (
                <li key={skill.id} className="flex flex-wrap items-center gap-3 border border-maroon/12 bg-beige p-3">
                  {editingSkillId === skill.id ? (
                    <>
                      <input value={editingSkillName} onChange={(event) => setEditingSkillName(event.target.value)} aria-label="Edit skill name" className="min-w-0 flex-1 border border-maroon/18 bg-cream px-3 py-2 text-sm outline-none focus:border-maroon" />
                      <button type="button" disabled={busy} onClick={() => void saveSkill(skill)} aria-label="Save skill" className="p-1.5 text-maroon disabled:opacity-30"><Save size={15} aria-hidden /></button>
                      <button type="button" onClick={() => setEditingSkillId(null)} aria-label="Cancel editing skill" className="p-1.5 text-maroon"><X size={15} aria-hidden /></button>
                    </>
                  ) : (
                    <>
                      <span className="min-w-0 flex-1 basis-[calc(100%-4rem)] break-words text-sm font-semibold text-ink sm:basis-auto">{skill.name}</span>
                      <button type="button" title="Move up" aria-label={`Move ${skill.name} up`} disabled={busy || index === 0} onClick={() => void moveItem("skills", index, -1)} className="p-1.5 text-maroon disabled:opacity-30"><ArrowUp size={15} aria-hidden /></button>
                      <button type="button" title="Move down" aria-label={`Move ${skill.name} down`} disabled={busy || index === skills.length - 1} onClick={() => void moveItem("skills", index, 1)} className="p-1.5 text-maroon disabled:opacity-30"><ArrowDown size={15} aria-hidden /></button>
                      <button type="button" title="Edit skill" aria-label={`Edit ${skill.name}`} disabled={busy} onClick={() => { setEditingSkillId(skill.id); setEditingSkillName(skill.name); }} className="p-1.5 text-maroon disabled:opacity-30"><Pencil size={15} aria-hidden /></button>
                      <button type="button" title="Delete skill" aria-label={`Delete ${skill.name}`} disabled={busy} onClick={() => void deleteItem("skills", skill.id, skill.name)} className="p-1.5 text-red-700 disabled:opacity-30"><Trash2 size={15} aria-hidden /></button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}
