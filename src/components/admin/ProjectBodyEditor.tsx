"use client";

import { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import type { JSONContent } from "@tiptap/core";
import { Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered, Redo2, Undo2 } from "lucide-react";

const template: JSONContent = {
  type: "doc",
  content: ["Overview", "Goal", "Process", "Challenges", "Result"].flatMap((title) => [
    { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: title }] },
    { type: "paragraph" },
  ]),
};

export default function ProjectBodyEditor({ value, onChange, showTemplate = true }: { value: JSONContent | null; onChange: (value: JSONContent) => void; showTemplate?: boolean }) {
  const editor = useEditor({
    extensions: [StarterKit, Link.configure({ openOnClick: false, autolink: true, defaultProtocol: "https" })],
    content: value ?? { type: "doc", content: [{ type: "paragraph" }] },
    immediatelyRender: false,
    onUpdate: ({ editor: current }) => onChange(current.getJSON()),
    editorProps: { attributes: { class: "project-editor-content focus:outline-none" } },
  });

  useEffect(() => {
    if (editor && value && JSON.stringify(editor.getJSON()) !== JSON.stringify(value)) editor.commands.setContent(value);
  }, [editor, value]);

  if (!editor) return <div className="min-h-48 border border-maroon/18 bg-beige p-4" />;
  const button = (label: string, active: boolean, action: () => void, icon: React.ReactNode) => (
    <button type="button" aria-label={label} title={label} onClick={action} className={`inline-flex h-9 w-9 items-center justify-center border ${active ? "border-maroon bg-maroon text-cream" : "border-maroon/15 text-maroon hover:bg-beige"}`}>{icon}</button>
  );

  return <div className="border border-maroon/18 bg-beige">
    <div className="flex flex-wrap items-center gap-1 border-b border-maroon/15 bg-cream p-2">
      {button("Heading 2", editor.isActive("heading", { level: 2 }), () => editor.chain().focus().toggleHeading({ level: 2 }).run(), <Heading2 size={16} />)}
      {button("Heading 3", editor.isActive("heading", { level: 3 }), () => editor.chain().focus().toggleHeading({ level: 3 }).run(), <Heading3 size={16} />)}
      {button("Bold", editor.isActive("bold"), () => editor.chain().focus().toggleBold().run(), <Bold size={16} />)}
      {button("Italic", editor.isActive("italic"), () => editor.chain().focus().toggleItalic().run(), <Italic size={16} />)}
      {button("Bulleted list", editor.isActive("bulletList"), () => editor.chain().focus().toggleBulletList().run(), <List size={16} />)}
      {button("Numbered list", editor.isActive("orderedList"), () => editor.chain().focus().toggleOrderedList().run(), <ListOrdered size={16} />)}
      {button("Add link", editor.isActive("link"), () => { const href = window.prompt("Link URL"); if (href) editor.chain().focus().setLink({ href }).run(); }, <Link2 size={16} />)}
      <span className="mx-1 h-6 w-px bg-maroon/15" />
      {button("Undo", false, () => editor.chain().focus().undo().run(), <Undo2 size={16} />)}
      {button("Redo", false, () => editor.chain().focus().redo().run(), <Redo2 size={16} />)}
      {showTemplate && <button type="button" onClick={() => editor.commands.setContent(template)} className="ml-auto border border-maroon/18 px-3 py-2 text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-maroon">Insert template</button>}
    </div>
    <EditorContent editor={editor} />
  </div>;
}
