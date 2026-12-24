"use client";

import Image from "next/image";
import Link from "next/link";
import { ChangeEvent, FormEvent, ReactNode, useCallback, useEffect, useState } from "react";
import { ArrowLeft, LockKeyhole, LogOut, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { createClient } from "@supabase/supabase-js";
import { projectCategories, type Project } from "@/data/content";
import { isAllowedProjectMediaUrl } from "@/lib/projectMedia";

const frameOptions = ["4:5", "9:16", "1:1", "3:2", "16:9", "21:9"] as const;

type ProjectFormState = {
  title: string;
  category: Exclude<(typeof projectCategories)[number], "All">;
  image: string;
  alt: string;
  frame: string;
  detailImages: string;
  detailFrame: string;
  writeup: string;
  toolsUsed: string;
};

const emptyForm = (): ProjectFormState => ({
  title: "",
  category: "Character Modeling",
  image: "",
  alt: "",
  frame: "portrait",
  detailImages: "",
  detailFrame: "wide",
  writeup: "",
  toolsUsed: "",
});

const categoryOptions = projectCategories.filter(
  (category): category is Exclude<(typeof projectCategories)[number], "All"> => category !== "All",
);

type AuthStatus = "checking" | "authenticated" | "unauthenticated";

function projectToForm(project: Project): ProjectFormState {
  return {
    title: project.title,
    category: project.category,
    image: project.image,
    alt: project.alt,
    frame: project.frame ?? "portrait",
    detailImages: project.detailImages.join("\n"),
    detailFrame: project.detailFrame ?? "wide",
    writeup: project.writeup,
    toolsUsed: project.toolsUsed.join(", "),
  };
}

function formToPayload(form: ProjectFormState) {
  return {
    title: form.title,
    category: form.category,
    image: form.image,
    alt: form.alt,
    frame: form.frame,
    detailImages: form.detailImages
      .split(/[\s]+/)
      .map((line) => line.trim())
      .filter(Boolean),
    detailFrame: form.detailFrame,
    writeup: form.writeup,
    toolsUsed: form.toolsUsed
      .split(",")
      .map((tool) => tool.trim())
      .filter(Boolean),
  };
}

async function uploadProjectFile(file: File, folder: string) {
  const response = await fetch("/api/projects/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: file.name, type: file.type, size: file.size, folder }),
  });
  const data = (await response.json()) as { path?: string; token?: string; publicUrl?: string; error?: string };

  if (!response.ok || !data.path || !data.token || !data.publicUrl) {
    throw new Error(data.error ?? "Failed to upload file.");
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) throw new Error("Supabase browser configuration is missing.");
  const supabase = createClient(supabaseUrl, anonKey);
  const bucket = process.env.NEXT_PUBLIC_SUPABASE_STORAGE_BUCKET ?? "project-media";
  const { error } = await supabase.storage.from(bucket).uploadToSignedUrl(data.path, data.token, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) throw new Error(error.message);
  return data.publicUrl;
}

function filenameFromUrl(value: string) {
  try {
    const name = decodeURIComponent(new URL(value).pathname.split("/").pop() ?? "cover");
    return name.replace(/\.[^.]+$/, "") || "Cover image";
  } catch {
    return "Cover image";
  }
}

export default function AdminPage() {
  const [authStatus, setAuthStatus] = useState<AuthStatus>("checking");
  const [password, setPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [projects, setProjects] = useState<Project[]>([]);
  const [form, setForm] = useState<ProjectFormState>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingDetails, setUploadingDetails] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/projects");
      if (!response.ok) {
        throw new Error("Failed to load projects.");
      }
      const data = (await response.json()) as Project[];
      setProjects(data);
    } catch {
      setError("Could not load projects.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const response = await fetch("/api/admin/session", { cache: "no-store" });
        const data = (await response.json()) as { authenticated?: boolean };

        if (!active) {
          return;
        }

        if (response.ok && data.authenticated) {
          setAuthStatus("authenticated");
          await loadProjects();
          return;
        }
      } catch {
        // Fall through to the login view.
      }

      if (active) {
        setAuthStatus("unauthenticated");
        setLoading(false);
      }
    }

    checkSession();

    return () => {
      active = false;
    };
  }, [loadProjects]);

  const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoggingIn(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "Could not log in.");
      }

      setPassword("");
      setAuthStatus("authenticated");
      await loadProjects();
    } catch (loginError) {
      setError(loginError instanceof Error ? loginError.message : "Could not log in.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    setError(null);
    setMessage(null);

    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      resetForm();
      setProjects([]);
      setAuthStatus("unauthenticated");
      setLoggingOut(false);
    }
  };

  const resetForm = () => {
    setForm(emptyForm());
    setEditingId(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);

    const payload = formToPayload(form);
    const mediaUrls = [payload.image, ...payload.detailImages];
    if (mediaUrls.some((url) => !isAllowedProjectMediaUrl(url))) {
      setError("Use HTTPS media URLs from the hosts configured in next.config.ts. Supabase links must be public Storage URLs; signed and dashboard links are not supported.");
      setSaving(false);
      return;
    }
    if (!payload.alt.trim()) payload.alt = filenameFromUrl(payload.image);

    try {
      const response = await fetch(editingId ? `/api/projects/${editingId}` : "/api/projects", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = (await response.json()) as { error?: string };
        if (response.status === 401) {
          setAuthStatus("unauthenticated");
        }
        throw new Error(data.error ?? "Failed to save project.");
      }

      setMessage(editingId ? "Project updated successfully." : "Project added successfully.");
      resetForm();
      await loadProjects();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Failed to save project.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (project: Project) => {
    setEditingId(project.id);
    setForm(projectToForm(project));
    setMessage(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this project?")) {
      return;
    }

    setError(null);
    setMessage(null);

    try {
      const response = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      if (!response.ok) {
        if (response.status === 401) {
          setAuthStatus("unauthenticated");
        }
        throw new Error("Failed to delete project.");
      }

      if (editingId === id) {
        resetForm();
      }

      setMessage("Project deleted.");
      await loadProjects();
    } catch {
      setError("Could not delete project.");
    }
  };

  const handleCoverUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    setUploadingCover(true);
    setError(null);

    try {
      const url = await uploadProjectFile(file, form.title || "project-cover");
      setForm((current) => ({ ...current, image: url, alt: current.alt || file.name.replace(/\.[^.]+$/, "") }));
      setMessage("Cover image uploaded.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Failed to upload cover image.");
    } finally {
      setUploadingCover(false);
      event.target.value = "";
    }
  };

  const handleDetailUploads = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);

    if (files.length === 0) {
      return;
    }

    setUploadingDetails(true);
    setError(null);

    try {
      const urls = await Promise.all(files.map((file) => uploadProjectFile(file, form.title || "project-media")));
      setForm((current) => ({
        ...current,
        detailImages: [current.detailImages, ...urls].filter(Boolean).join("\n"),
      }));
      setMessage(`${urls.length} media file${urls.length === 1 ? "" : "s"} uploaded.`);
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Failed to upload media.");
    } finally {
      setUploadingDetails(false);
      event.target.value = "";
    }
  };

  const authShell = (content: ReactNode) => (
    <div className="min-h-screen bg-beige text-ink">
      <header className="border-b border-maroon/12 bg-cream">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <div>
            <p className="label-caps">Admin</p>
            <h1 className="mt-2 font-display text-3xl font-semibold text-maroon">Project Manager</h1>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-maroon transition-colors hover:text-maroon-soft"
          >
            <ArrowLeft size={15} aria-hidden />
            Back to site
          </Link>
        </div>
      </header>
      {content}
    </div>
  );

  if (authStatus === "checking") {
    return authShell(
      <main className="mx-auto flex max-w-6xl px-5 py-16 sm:px-8">
        <p className="text-sm text-muted">Checking admin session...</p>
      </main>,
    );
  }

  if (authStatus === "unauthenticated") {
    return authShell(
      <main className="mx-auto flex max-w-6xl px-5 py-10 sm:px-8">
        <section className="w-full max-w-md border border-maroon/12 bg-cream p-6 sm:p-8">
          <div className="mb-6">
            <LockKeyhole className="mb-4 text-maroon" size={28} aria-hidden />
            <h2 className="text-xl font-semibold text-ink">Admin Login</h2>
          </div>

          <form className="space-y-5" onSubmit={handleLogin}>
            <label className="block">
              <span className="label-caps">Password</span>
              <input
                required
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 w-full border border-maroon/18 bg-beige px-4 py-3 text-sm outline-none focus:border-maroon"
                autoComplete="current-password"
              />
            </label>

            {error && <p className="text-sm font-medium text-red-700">{error}</p>}

            <button
              type="submit"
              disabled={loggingIn}
              className="inline-flex items-center gap-2 border border-maroon bg-maroon px-5 py-3 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-cream transition-opacity disabled:opacity-60"
            >
              <LockKeyhole size={14} aria-hidden />
              {loggingIn ? "Logging in..." : "Log in"}
            </button>
          </form>
        </section>
      </main>,
    );
  }

  return (
    <div className="min-h-screen bg-beige text-ink">
      <header className="border-b border-maroon/12 bg-cream">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5 sm:px-8">
          <div>
            <p className="label-caps">Admin</p>
            <h1 className="mt-2 font-display text-3xl font-semibold text-maroon">Project Manager</h1>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-maroon transition-opacity disabled:opacity-60"
            >
              <LogOut size={15} aria-hidden />
              {loggingOut ? "Logging out..." : "Log out"}
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-maroon transition-colors hover:text-maroon-soft"
            >
              <ArrowLeft size={15} aria-hidden />
              Back to site
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-10 px-5 py-10 lg:grid-cols-[1.1fr_0.9fr] lg:px-8">
        <section className="border border-maroon/12 bg-cream p-6 sm:p-8">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 className="text-xl font-semibold text-ink">{editingId ? "Edit Project" : "Add New Project"}</h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-maroon"
              >
                Cancel edit
              </button>
            )}
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <label className="block">
              <span className="label-caps">Title</span>
              <input
                required
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                className="mt-2 w-full border border-maroon/18 bg-beige px-4 py-3 text-sm outline-none focus:border-maroon"
              />
            </label>

            <label className="block">
              <span className="label-caps">Category</span>
              <select
                value={form.category}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    category: event.target.value as ProjectFormState["category"],
                  }))
                }
                className="mt-2 w-full border border-maroon/18 bg-beige px-4 py-3 text-sm outline-none focus:border-maroon"
              >
                {categoryOptions.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="label-caps">Cover image URL</span>
              <span className="mt-1 block text-sm text-muted">Upload an image or paste a URL</span>
              <input
                required
                type="url"
                value={form.image}
                onChange={(event) => setForm((current) => ({ ...current, image: event.target.value, alt: current.alt || filenameFromUrl(event.target.value) }))}
                className="mt-2 w-full border border-maroon/18 bg-beige px-4 py-3 text-sm outline-none focus:border-maroon"
              />
            </label>

            <label className="block">
              <span className="label-caps">Cover frame</span>
              <select value={form.frame === "portrait" ? "4:5" : form.frame} onChange={(event) => setForm((current) => ({ ...current, frame: event.target.value === "4:5" ? "portrait" : event.target.value }))} className="mt-2 w-full border border-maroon/18 bg-beige px-4 py-3 text-sm outline-none focus:border-maroon">
                {frameOptions.map((frame) => <option key={frame} value={frame}>{frame}</option>)}
              </select>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 border border-maroon/18 px-4 py-3 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-maroon transition-colors hover:border-maroon">
              <Upload size={14} aria-hidden />
              {uploadingCover ? "Uploading cover..." : "Upload cover image"}
              <input
                type="file"
                accept="image/*"
                disabled={uploadingCover || saving}
                onChange={handleCoverUpload}
                className="sr-only"
              />
            </label>

            <label className="block">
              <span className="label-caps">Image alt text</span>
              <input
                required
                value={form.alt}
                onChange={(event) => setForm((current) => ({ ...current, alt: event.target.value }))}
                className="mt-2 w-full border border-maroon/18 bg-beige px-4 py-3 text-sm outline-none focus:border-maroon"
              />
            </label>

            <label className="block">
              <span className="label-caps">Detail media URLs</span>
              <span className="mt-1 block text-sm text-muted">Paste public URLs separated by spaces or new lines</span>
              <textarea
                rows={4}
                value={form.detailImages}
                onChange={(event) => setForm((current) => ({ ...current, detailImages: event.target.value }))}
                className="mt-2 w-full border border-maroon/18 bg-beige px-4 py-3 text-sm outline-none focus:border-maroon"
              />
            </label>

            <label className="block">
              <span className="label-caps">Detail media frame</span>
              <select value={form.detailFrame === "wide" ? "16:9" : form.detailFrame} onChange={(event) => setForm((current) => ({ ...current, detailFrame: event.target.value === "16:9" ? "wide" : event.target.value }))} className="mt-2 w-full border border-maroon/18 bg-beige px-4 py-3 text-sm outline-none focus:border-maroon">
                {frameOptions.map((frame) => <option key={frame} value={frame}>{frame}</option>)}
              </select>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 border border-maroon/18 px-4 py-3 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-maroon transition-colors hover:border-maroon">
              <Upload size={14} aria-hidden />
              {uploadingDetails ? "Uploading media..." : "Upload images/videos"}
              <input
                type="file"
                accept="image/*,video/mp4,video/webm,video/quicktime"
                multiple
                disabled={uploadingDetails || saving}
                onChange={handleDetailUploads}
                className="sr-only"
              />
            </label>

            <label className="block">
              <span className="label-caps">Writeup</span>
              <textarea
                required
                rows={5}
                value={form.writeup}
                onChange={(event) => setForm((current) => ({ ...current, writeup: event.target.value }))}
                className="mt-2 w-full border border-maroon/18 bg-beige px-4 py-3 text-sm outline-none focus:border-maroon"
              />
            </label>

            <label className="block">
              <span className="label-caps">Tools used</span>
              <span className="mt-1 block text-sm text-muted">Comma separated, e.g. Blender, Maya, ZBrush</span>
              <input
                value={form.toolsUsed}
                onChange={(event) => setForm((current) => ({ ...current, toolsUsed: event.target.value }))}
                className="mt-2 w-full border border-maroon/18 bg-beige px-4 py-3 text-sm outline-none focus:border-maroon"
              />
            </label>

            {message && <p className="text-sm font-medium text-maroon">{message}</p>}
            {error && <p className="text-sm font-medium text-red-700">{error}</p>}

            <button
              type="submit"
              disabled={saving || uploadingCover || uploadingDetails}
              className="inline-flex items-center gap-2 border border-maroon bg-maroon px-5 py-3 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-cream transition-opacity disabled:opacity-60"
            >
              {editingId ? <Pencil size={14} aria-hidden /> : <Plus size={14} aria-hidden />}
              {saving ? "Saving..." : editingId ? "Update project" : "Add project"}
            </button>
          </form>
        </section>

        <section>
          <h2 className="label-caps">Existing Projects</h2>
          {loading ? (
            <p className="mt-4 text-muted">Loading projects...</p>
          ) : projects.length === 0 ? (
            <p className="mt-4 text-muted">No projects yet.</p>
          ) : (
            <ul className="mt-5 space-y-4">
              {projects.map((project) => (
                <li key={project.id} className="border border-maroon/12 bg-cream p-4">
                  <div className="flex gap-4">
                    <div className="relative h-20 w-16 shrink-0 overflow-hidden border border-maroon/12 bg-sand">
                      <Image
                        src={project.image}
                        alt={project.alt}
                        fill
                        className="object-cover"
                        sizes="64px"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-ink">{project.title}</h3>
                      <p className="mt-1 text-[0.68rem] font-semibold uppercase tracking-[0.16em] text-maroon">
                        {project.category}
                      </p>
                      <p className="mt-2 line-clamp-2 text-sm text-muted">{project.writeup}</p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleEdit(project)}
                          className="inline-flex items-center gap-1 border border-maroon/18 px-3 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-maroon"
                        >
                          <Pencil size={12} aria-hidden />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(project.id)}
                          className="inline-flex items-center gap-1 border border-red-200 px-3 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-red-700"
                        >
                          <Trash2 size={12} aria-hidden />
                          Delete
                        </button>
                        <Link
                          href={`/work/${project.id}`}
                          className="inline-flex items-center border border-maroon/18 px-3 py-2 text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-maroon"
                        >
                          View
                        </Link>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
