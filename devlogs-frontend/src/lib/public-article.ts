import sanitizeHtml from "sanitize-html";
import { parseDocument, DomUtils } from "htmlparser2";
import type { AnyNode } from "domhandler";
import hljs from "highlight.js/lib/core";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import java from "highlight.js/lib/languages/java";
import python from "highlight.js/lib/languages/python";
import xml from "highlight.js/lib/languages/xml";
import css from "highlight.js/lib/languages/css";
import json from "highlight.js/lib/languages/json";
import bash from "highlight.js/lib/languages/bash";
import { ARTICLE_HTML_PREFIX, isRichArticle } from "@/lib/article-content";

for (const [name, language] of Object.entries({
  javascript,
  typescript,
  java,
  python,
  html: xml,
  xml,
  css,
  json,
  bash,
}))
  hljs.registerLanguage(name, language);

export type ContentsEntry = { id: string; text: string; depth: number };

export function publicMediaUrl(value: string | undefined): string | undefined {
  if (!value || /[\u0000-\u0020]/.test(value)) return undefined;
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\"))
    return value;
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}

export function sanitizedPublicHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "p",
      "h1",
      "h2",
      "h3",
      "strong",
      "em",
      "s",
      "u",
      "code",
      "pre",
      "ul",
      "ol",
      "li",
      "blockquote",
      "a",
      "br",
      "hr",
      "figure",
      "figcaption",
      "img",
      "video",
      "source",
    ],
    allowedAttributes: {
      a: ["href", "title"],
      code: ["class"],
      ol: ["start"],
      img: ["src", "alt", "width", "height"],
      video: ["src", "poster", "title", "width", "height"],
      source: ["src", "type"],
    },
    allowedClasses: { code: ["language-*"] },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: {
      img: ["http", "https"],
      video: ["http", "https"],
      source: ["http", "https"],
    },
    allowProtocolRelative: false,
    parseStyleAttributes: false,
    transformTags: {
      img: (_tag, attrs) => ({
        tagName: "img",
        attribs: { ...attrs, src: publicMediaUrl(attrs.src) ?? "" },
      }),
      video: (_tag, attrs) => ({
        tagName: "video",
        attribs: {
          src: publicMediaUrl(attrs.src) ?? "",
          poster: publicMediaUrl(attrs.poster) ?? "",
          title: attrs.title ?? "",
          width: attrs.width ?? "",
          height: attrs.height ?? "",
        },
      }),
      source: (_tag, attrs) => ({
        tagName: "source",
        attribs: {
          src: publicMediaUrl(attrs.src) ?? "",
          type: ["video/mp4", "video/webm"].includes(attrs.type)
            ? attrs.type
            : "",
        },
      }),
    },
  });
}

export function preparePublicArticle(content: string) {
  const rich = isRichArticle(content);
  const nodes: AnyNode[] = rich
    ? parseDocument(
        sanitizedPublicHtml(content.slice(ARTICLE_HTML_PREFIX.length)),
      ).children
    : [];
  const toc: ContentsEntry[] = [];
  const used = new Set<string>();
  function visit(node: AnyNode) {
    if (node.type !== "tag" || node.name === "pre" || node.name === "code")
      return;
    if (/^h[123]$/.test(node.name)) {
      const text = DomUtils.textContent(node).trim();
      if (text) {
        const base =
          "section-" +
          (text
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, "")
            .slice(0, 80) || "heading");
        let id = base;
        let count = 2;
        while (used.has(id)) id = `${base}-${count++}`;
        used.add(id);
        node.attribs.id = id;
        toc.push({ id, text, depth: Number(node.name.slice(1)) });
      }
    }
    node.children.forEach(visit);
  }
  nodes.forEach(visit);
  const text = rich
    ? nodes.map((node) => DomUtils.textContent(node)).join(" ")
    : content;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return {
    rich,
    plain: rich ? "" : content,
    nodes,
    toc,
    readingMinutes: Math.max(1, Math.ceil(words / 220)),
  };
}

export function highlightedCode(code: string, requestedLanguage: string) {
  const aliases: Record<string, string> = {
    js: "javascript",
    ts: "typescript",
    py: "python",
    sh: "bash",
    jsx: "javascript",
    tsx: "typescript",
  };
  const language = aliases[requestedLanguage] ?? requestedLanguage;
  if (!hljs.getLanguage(language)) return { language: "text", html: null };
  const html = sanitizeHtml(
    hljs.highlight(code, { language, ignoreIllegals: true }).value,
    {
      allowedTags: ["span"],
      allowedAttributes: { span: ["class"] },
      allowedClasses: { span: [/^hljs-[a-z0-9_-]+$/i] },
    },
  );
  return { language, html };
}
