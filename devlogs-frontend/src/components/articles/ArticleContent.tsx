/* eslint-disable @next/next/no-img-element -- Media is loaded through the API, outside the Next image allowlist. */
import { createElement, type ReactNode } from "react";
import { parseDocument } from "htmlparser2";
import type { AnyNode } from "domhandler";
import {
  ARTICLE_HTML_PREFIX,
  isRichArticle,
  previewArticleHtml,
} from "@/lib/article-content";
import { ArticleVideoPlayer } from "./ArticleVideoPlayer";

/** Turns sanitized HTML into elements, so videos can use our own player. */
function renderNode(node: AnyNode, index: number): ReactNode {
  if (node.type === "text") return node.data;
  if (node.type !== "tag") return null;
  const { class: className, ...attributes } = node.attribs;
  if (node.name === "video")
    return (
      <ArticleVideoPlayer
        key={index}
        src={attributes.src}
        title={attributes.title}
        width={attributes.width}
        height={attributes.height}
      />
    );
  if (node.name === "img")
    return <img key={index} {...attributes} alt={attributes.alt ?? ""} />;
  return createElement(
    node.name,
    { key: index, className, ...attributes },
    ...(node.children.length ? [node.children.map(renderNode)] : []),
  );
}

export function ArticleContent({ content }: { content: string }) {
  if (!isRichArticle(content))
    return <div className="article-content whitespace-pre-wrap">{content}</div>;
  const html = previewArticleHtml(content.slice(ARTICLE_HTML_PREFIX.length));
  return (
    <div className="article-content">
      {parseDocument(html).children.map(renderNode)}
    </div>
  );
}
