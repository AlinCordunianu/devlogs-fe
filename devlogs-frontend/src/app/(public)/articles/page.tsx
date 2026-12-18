import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { publicationMetadata } from "@/lib/public-metadata";
import { articlePageNumber } from "@/lib/pagination";
import {
  ArticleList,
  ArticleListLoading,
} from "@/components/public/ArticleList";
import { publishedPostsPage } from "@/services/public-posts";
import { ScrollReveal } from "@/components/motion/ScrollReveal";

export const metadata = publicationMetadata(
  "Articles",
  "Engineering experiments and technical deep dives from the DevLogs notebook.",
  "/articles",
);

type Props = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function Articles({ searchParams }: Props) {
  const parameters = await searchParams;
  const page = articlePageNumber(parameters.page);
  if (parameters.page !== undefined && parameters.page !== String(page)) {
    redirect(`/articles?page=${page}`);
  }
  let result;
  try {
    result = await publishedPostsPage(page);
  } catch {
    return (
      <ScrollReveal
        as="section"
        className="publication-articles-state"
        aria-labelledby="articles-error"
      >
        <h2 id="articles-error" data-reveal>
          Articles will be back.
        </h2>
        <p data-reveal>
          We couldn’t load the articles. Please try again shortly.
        </p>
        <a
          className="publication-text-link"
          href={`/articles?page=${page}`}
          data-reveal
        >
          Try again <span aria-hidden="true">&#8594;</span>
        </a>
      </ScrollReveal>
    );
  }
  if (page > Math.max(1, result.totalPages)) {
    redirect(`/articles?page=${Math.max(1, result.totalPages)}`);
  }
  if (!result.totalElements) {
    return (
      <ScrollReveal
        as="section"
        className="publication-articles-state"
        aria-labelledby="articles-empty"
      >
        <h2 id="articles-empty" data-reveal>
          The first entry is on its way.
        </h2>
        <p data-reveal>Published articles will appear here.</p>
      </ScrollReveal>
    );
  }
  return (
    <>
      <ScrollReveal
        key={`rows-${page}`}
        selector=".publication-article-row"
        stagger={0.1}
        duration={0.5}
        delay={0.12}
      >
        <ArticleList posts={result.content} />
      </ScrollReveal>
      <ScrollReveal
        key={`pagination-${page}`}
        as="nav"
        aria-label="Article pagination"
        className="publication-pagination"
      >
        <p data-reveal>
          Page {page} of {result.totalPages} · {result.totalElements} articles
        </p>
        <div data-reveal>
          {result.first ? (
            <span aria-disabled="true">Previous</span>
          ) : (
            <Link href={`/articles?page=${page - 1}`} prefetch={false}>
              Previous
            </Link>
          )}
          {result.last ? (
            <span aria-disabled="true">Next</span>
          ) : (
            <Link href={`/articles?page=${page + 1}`} prefetch={false}>
              Next
            </Link>
          )}
        </div>
      </ScrollReveal>
    </>
  );
}

export default function ArticlesPage(props: Props) {
  return (
    <main
      id="publication-content"
      className="publication-container articles-page"
    >
      <ScrollReveal
        as="header"
        mode="load"
        stagger={0.12}
        className="publication-page-heading"
      >
        <h1 data-reveal>The notebook.</h1>
        <p data-reveal>
          Experiments, explanations, and the occasional useful failure.
        </p>
      </ScrollReveal>
      <Suspense fallback={<ArticleListLoading />}>
        <Articles {...props} />
      </Suspense>
    </main>
  );
}
