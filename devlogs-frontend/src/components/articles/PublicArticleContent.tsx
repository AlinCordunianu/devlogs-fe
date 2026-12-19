/* eslint-disable @next/next/no-img-element -- Article media URLs are sanitized at runtime; unknown future hosts cannot use a fixed Next image allowlist. */
import { createElement, type ReactNode } from "react";
import { DomUtils } from "htmlparser2";
import type { AnyNode } from "domhandler";
import {
  highlightedCode,
  preparePublicArticle,
  publicMediaUrl,
  type ContentsEntry,
} from "@/lib/public-article";
import { PublicCodeBlock } from "./PublicCodeBlock";
import { ArticleVideoPlayer } from "./ArticleVideoPlayer";
import "./public-article.css";

function dimension(value: string | undefined): number | undefined {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 10000
    ? parsed
    : undefined;
}

function renderNode(node: AnyNode, index: number): ReactNode {
  if (node.type === "text") return node.data;
  if (node.type !== "tag") return null;
  const children = node.children.map(renderNode);
  const attrs = node.attribs;
  if (node.name === "pre") {
    const codeNode = node.children.find(
      (child) => child.type === "tag" && child.name === "code",
    );
    const code = DomUtils.textContent(codeNode ?? node);
    const language =
      codeNode?.type === "tag"
        ? (codeNode.attribs.class?.match(/language-([a-z0-9_-]+)/i)?.[1] ??
          "text")
        : "text";
    return (
      <PublicCodeBlock
        key={index}
        code={code}
        {...highlightedCode(code, language)}
      />
    );
  }
  if (node.name === "a")
    return (
      <a
        key={index}
        href={attrs.href}
        title={attrs.title}
        rel="noopener noreferrer"
      >
        {children}
      </a>
    );
  if (node.name === "img") {
    const src = publicMediaUrl(attrs.src);
    return src ? (
      <img
        key={index}
        src={src}
        alt={attrs.alt ?? ""}
        width={dimension(attrs.width)}
        height={dimension(attrs.height)}
        loading="lazy"
        decoding="async"
      />
    ) : null;
  }
  if (node.name === "video")
    return (
      <ArticleVideoPlayer
        key={index}
        width={dimension(attrs.width)}
        height={dimension(attrs.height)}
        title={attrs.title || undefined}
        src={publicMediaUrl(attrs.src)}
        poster={publicMediaUrl(attrs.poster)}
      >
        {children}
      </ArticleVideoPlayer>
    );
  if (node.name === "source") {
    const src = publicMediaUrl(attrs.src);
    return src ? (
      <source key={index} src={src} type={attrs.type || undefined} />
    ) : null;
  }
  if (node.name === "ol")
    return (
      <ol
        key={index}
        start={
          attrs.start && /^-?\d+$/.test(attrs.start)
            ? Number(attrs.start)
            : undefined
        }
      >
        {children}
      </ol>
    );
  if (node.name === "br" || node.name === "hr")
    return createElement(node.name, { key: index });
  return createElement(
    node.name,
    { key: index, ...(/^h[123]$/.test(node.name) ? { id: attrs.id } : {}) },
    children,
  );
}

export function PublicArticleContent({ content }: { content: string }) {
  const model = preparePublicArticle(content);
  return (
    <div className="article-reading">
      {model.rich ? (
        model.nodes.map(renderNode)
      ) : (
        <div className="legacy-article">{model.plain}</div>
      )}
    </div>
  );
}

export function ArticleContents({
  entries,
  mobile = false,
}: {
  entries: ContentsEntry[];
  mobile?: boolean;
}) {
  if (!entries.length) return null;
  const list = (
    <ol>
      {entries.map((entry) => (
        <li key={entry.id} data-depth={entry.depth}>
          <a href={`#${entry.id}`}>{entry.text}</a>
        </li>
      ))}
    </ol>
  );
  return mobile ? (
    <details className="public-toc-mobile">
      <summary>On this page</summary>
      <nav aria-label="On this page">{list}</nav>
    </details>
  ) : (
    <nav className="public-toc" aria-label="On this page">
      <h2>On this page</h2>
      {list}
    </nav>
  );
}
