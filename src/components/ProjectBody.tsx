import type { ReactNode } from "react";
import type { JSONContent } from "@tiptap/core";

function safeHref(value: unknown) {
  if (typeof value !== "string") return undefined;
  try {
    const url = new URL(value, "https://portfolio.invalid");
    return ["https:", "http:", "mailto:"].includes(url.protocol) ? value : undefined;
  } catch { return undefined; }
}

function renderNode(node: JSONContent, key: string): ReactNode {
  if (node.type === "text") {
    let result: ReactNode = node.text ?? "";
    for (const mark of node.marks ?? []) {
      if (mark.type === "bold") result = <strong key={`${key}-bold`}>{result}</strong>;
      if (mark.type === "italic") result = <em key={`${key}-italic`}>{result}</em>;
      if (mark.type === "link") {
        const href = safeHref(mark.attrs?.href);
        if (href) result = <a key={`${key}-link`} href={href} rel="noreferrer" className="underline underline-offset-4">{result}</a>;
      }
    }
    return result;
  }
  const children = (node.content ?? []).map((child, index) => renderNode(child, `${key}-${index}`));
  switch (node.type) {
    case "doc": return <>{children}</>;
    case "paragraph": return <p key={key}>{children}</p>;
    case "heading": return node.attrs?.level === 3 ? <h3 key={key}>{children}</h3> : <h2 key={key}>{children}</h2>;
    case "bulletList": return <ul key={key}>{children}</ul>;
    case "orderedList": return <ol key={key}>{children}</ol>;
    case "listItem": return <li key={key}>{children}</li>;
    case "hardBreak": return <br key={key} />;
    case "blockquote": return <blockquote key={key}>{children}</blockquote>;
    case "horizontalRule": return <hr key={key} />;
    default: return <>{children}</>;
  }
}

export default function ProjectBody({ body }: { body: JSONContent }) {
  return <div className="project-prose">{renderNode(body, "body")}</div>;
}
