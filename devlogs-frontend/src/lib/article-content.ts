import sanitizeHtml from "sanitize-html";

// A marker avoids guessing whether legacy text containing <code> is HTML.
export const ARTICLE_HTML_PREFIX = "<!--devlogs:html:v1-->";

export function isRichArticle(content: string): boolean {
  return content.startsWith(ARTICLE_HTML_PREFIX);
}

const MEDIA_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/** Where an admin can view an uploaded file, published or not. */
export function mediaPreviewUrl(mediaId: string): string {
  const api = process.env.NEXT_PUBLIC_API_URL ?? "";
  return `${api}/api/admin/media/${encodeURIComponent(mediaId)}/content`;
}

/** Sanitized HTML for the admin preview, with media loaded through the API. */
export function previewArticleHtml(html: string): string {
  const throughApi = (
    tagName: string,
    attributes: Record<string, string>,
  ) => ({
    tagName,
    attribs: {
      ...attributes,
      src: mediaPreviewUrl(attributes["data-media-id"]),
    },
  });
  return sanitizeHtml(sanitizeArticleHtml(html), {
    allowedTags: false,
    allowedAttributes: false,
    transformTags: { img: throughApi, video: throughApi },
  });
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
      "img",
      "video",
    ],
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
      code: ["class"],
      ol: ["start"],
      img: ["src", "alt", "width", "height", "data-media-id"],
      video: [
        "src",
        "title",
        "width",
        "height",
        "controls",
        "preload",
        "data-media-id",
      ],
    },
    allowedClasses: { code: ["language-*"] },
    allowedSchemes: ["http", "https", "mailto"],
    allowedSchemesByTag: { img: ["http", "https"], video: ["http", "https"] },
    allowProtocolRelative: false,
    // Only uploaded files are allowed.
    exclusiveFilter: ({ tag, attribs }) =>
      (tag === "img" || tag === "video") &&
      !MEDIA_ID.test(attribs["data-media-id"] ?? ""),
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
