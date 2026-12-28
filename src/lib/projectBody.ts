import type { JSONContent } from "@tiptap/core";

export function hasProjectBodyContent(body: JSONContent | null | undefined): body is JSONContent {
  if (!body) return false;
  if (typeof body.text === "string" && body.text.trim()) return true;
  return (body.content ?? []).some((child) => hasProjectBodyContent(child));
}
