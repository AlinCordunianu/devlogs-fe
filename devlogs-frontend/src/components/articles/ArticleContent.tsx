import {
  ARTICLE_HTML_PREFIX,
  isRichArticle,
  sanitizeArticleHtml,
} from "@/lib/article-content";

export function ArticleContent({ content }: { content: string }) {
  if (!isRichArticle(content))
    return <div className="article-content whitespace-pre-wrap">{content}</div>;
  return (
    <div
      className="article-content"
      dangerouslySetInnerHTML={{
        __html: sanitizeArticleHtml(content.slice(ARTICLE_HTML_PREFIX.length)),
      }}
    />
  );
}
