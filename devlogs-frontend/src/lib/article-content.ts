import sanitizeHtml from "sanitize-html";

// A marker avoids guessing whether legacy text containing <code> is HTML.
export const ARTICLE_HTML_PREFIX = "<!--devlogs:html:v1-->";

export function isRichArticle(content: string): boolean {
  return content.startsWith(ARTICLE_HTML_PREFIX);
}

export function sanitizeArticleHtml(html: string): string {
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
    ],
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
      code: ["class"],
      ol: ["start"],
    },
    allowedClasses: { code: ["language-*"] },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    transformTags: {
      a: (_tagName, attributes) => ({
        tagName: "a",
        attribs: { ...attributes, rel: "noopener noreferrer" },
      }),
    },
  });
}

export function encodeArticle(html: string): string {
  return ARTICLE_HTML_PREFIX + sanitizeArticleHtml(html);
}

export function editorDocument(content: string) {
  if (isRichArticle(content))
    return sanitizeArticleHtml(content.slice(ARTICLE_HTML_PREFIX.length));
  // Pass plain text as JSON text nodes, never parse legacy text as markup.
  return {
    type: "doc",
    content: content
      .split(/\r?\n/)
      .map((line) => ({
        type: "paragraph",
        ...(line ? { content: [{ type: "text", text: line }] } : {}),
      })),
  };
}

export function slugFromTitle(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 255)
    .replace(/-$/, "");
}
