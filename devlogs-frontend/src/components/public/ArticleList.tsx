import Link from "next/link";
import {
  articleDate,
  articleAuthor,
  publicationDate,
  type PublishedSummary,
} from "@/lib/public-post-data";

export function ArticleList({ posts }: { posts: PublishedSummary[] }) {
  return (
    <div className="publication-article-list">
      {posts.map((post) => (
        <article key={post.id} className="publication-article-row">
          <div className="article-cover-placeholder" aria-hidden="true">
            <span>&lt;/&gt;</span>
          </div>
          <div>
            <time dateTime={publicationDate(post)}>
              {articleDate(publicationDate(post))}
            </time>
            <h3>
              <Link href={`/articles/${encodeURIComponent(post.slug)}`}>
                {post.title}
              </Link>
            </h3>
            {post.excerpt && <p>{post.excerpt}</p>}
            {post.readingMinutes !== undefined && (
              <div className="article-list-meta">
                <span>{articleAuthor(post)}</span>
                <span>{post.readingMinutes} min read</span>
              </div>
            )}
          </div>
          <Link
            href={`/articles/${encodeURIComponent(post.slug)}`}
            aria-label={`Read ${post.title}`}
            className="article-row-arrow"
          >
            &#8599;
          </Link>
        </article>
      ))}
    </div>
  );
}

export function ArticleListLoading() {
  return (
    <div className="publication-loading" role="status">
      <span className="publication-loading-dot" />
      Loading articles...
    </div>
  );
}
