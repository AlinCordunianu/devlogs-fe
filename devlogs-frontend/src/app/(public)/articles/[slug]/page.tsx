import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { publishedPostBySlug } from "@/services/public-posts";
import { preparePublicArticle } from "@/lib/public-article";
import {
  articleDate,
  articleAuthor,
  publicationDate,
} from "@/lib/public-post-data";
import { publicationMetadata } from "@/lib/public-metadata";
import {
  PublicArticleContent,
  ArticleContents,
} from "@/components/articles/PublicArticleContent";
import { ArticleListLoading } from "@/components/public/ArticleList";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await publishedPostBySlug(slug);
  if (!post)
    return {
      title: "Article not found",
      robots: { index: false, follow: false },
    };
  const base = publicationMetadata(
    post.title,
    post.excerpt || "An engineering field note from DevLogs.",
    `/articles/${encodeURIComponent(post.slug)}`,
  );
  const validDate = (value: string) =>
    Number.isNaN(Date.parse(value)) ? undefined : value;
  return {
    ...base,
    openGraph: {
      ...base.openGraph,
      type: "article",
      publishedTime: validDate(post.createdAt),
      modifiedTime: validDate(post.updatedAt),
    },
  };
}

async function Article({ params }: Props) {
  const { slug } = await params;
  const post = await publishedPostBySlug(slug);
  if (!post) notFound();
  const authorName = articleAuthor(post);
  const model = preparePublicArticle(post.content);
  return (
    <>
      <header className="publication-article-header">
        <Link className="publication-text-link" href="/articles">
          &#8592; All articles
        </Link>
        <h1>{post.title}</h1>
        {post.excerpt && <p>{post.excerpt}</p>}
        <div className="article-meta">
          <time dateTime={publicationDate(post)}>
            {articleDate(publicationDate(post))}
          </time>
          <span>{model.readingMinutes} min read</span>
          <span>{authorName}</span>
        </div>
      </header>
      <ArticleContents entries={model.toc} mobile />
      <div className="publication-article-layout">
        <PublicArticleContent content={post.content} />
        <ArticleContents entries={model.toc} />
      </div>
      <div className="article-bottom-nav">
        <Link className="publication-text-link" href="/articles">
          &#8592; Back to the notebook
        </Link>
      </div>
    </>
  );
}

export default function ArticlePage(props: Props) {
  return (
    <main id="publication-content" className="publication-container">
      <Suspense fallback={<ArticleListLoading />}>
        <Article {...props} />
      </Suspense>
    </main>
  );
}
