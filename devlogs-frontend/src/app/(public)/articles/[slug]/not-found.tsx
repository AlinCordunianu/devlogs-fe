import Link from "next/link";
export default function ArticleNotFound() {
  return (
    <main
      id="publication-content"
      className="publication-container publication-error"
    >
      <h1>Page not found.</h1>
      <p>
        This article is not available. Explore the notebook for something else
        to read.
      </p>
      <Link className="publication-text-link" href="/articles">
        Back to articles &#8594;
      </Link>
    </main>
  );
}
