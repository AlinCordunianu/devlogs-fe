import { SITE_DESCRIPTION } from "@/lib/public-site";
import { publicationMetadata } from "@/lib/public-metadata";
import { Suspense } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  ArticleList,
  ArticleListLoading,
} from "@/components/public/ArticleList";
import { AmbientVideo } from "@/components/media/AmbientVideo";
import { latestPublishedPosts } from "@/services/public-posts";
import { HeroReveal } from "@/components/motion/HeroReveal";
import { ScrollReveal } from "@/components/motion/ScrollReveal";

export const metadata = publicationMetadata(undefined, SITE_DESCRIPTION, "/");

async function LatestArticles() {
  const result = await latestPublishedPosts();
  if (result.kind === "unavailable")
    return (
      <div className="publication-empty">
        <h3>The notebook will be back.</h3>
        <p>Articles are temporarily unavailable. Please check back soon.</p>
      </div>
    );
  if (!result.posts.length)
    return (
      <div className="publication-empty">
        <h3>The first entry is on its way.</h3>
        <p>
          Thoughtful experiments take time. Published articles will appear here.
        </p>
      </div>
    );
  return (
    <ScrollReveal
      selector=".publication-article-row"
      stagger={0.1}
      delay={0.15}
      duration={0.5}
    >
      <ArticleList posts={result.posts} />
    </ScrollReveal>
  );
}

export default function HomePage() {
  return (
    <main id="publication-content" className="publication-container home-page">
      <HeroReveal>
        <section className="publication-hero">
          <h1>
            <span data-hero-word>Build.</span>{" "}
            <span data-hero-word>Break.</span>
            <br />
            <span data-hero-word>Understand.</span>
          </h1>
          <div className="hero-baseline">
            <p data-hero-description>
              Engineering experiments, technical deep dives, and lessons learned
              along the way.
            </p>
            <Button asChild className="publication-primary" data-hero-action>
              <Link href="/articles">
                Explore articles<span aria-hidden="true">&#8599;</span>
              </Link>
            </Button>
          </div>
        </section>
        <div data-hero-video>
          <AmbientVideo
            src="/media/devlogs-generative-atlas.mp4"
            poster="/media/devlogs-generative-atlas-poster.webp"
            aria-label="Generative Atlas: evolving generative systems"
          />
        </div>
      </HeroReveal>
      <ScrollReveal
        as="section"
        className="publication-latest"
        aria-labelledby="latest-title"
      >
        <div className="publication-section-heading">
          <div>
            <h2 id="latest-title" data-reveal>
              Latest articles
            </h2>
            <p data-reveal>What worked. What failed. What became clearer.</p>
          </div>
          <Link href="/articles" className="publication-text-link" data-reveal>
            All articles <span aria-hidden="true">&#8594;</span>
          </Link>
        </div>
        <Suspense fallback={<ArticleListLoading />}>
          <LatestArticles />
        </Suspense>
      </ScrollReveal>
      <ScrollReveal as="section" className="publication-topic-note">
        <h2 data-reveal>
          From pixels
          <br />
          to predictions.
        </h2>
        <div>
          <p data-reveal>
            A closer look at the systems we build, from the interfaces people
            use to the models that help machines see.
          </p>
          <div className="publication-topics" data-reveal>
            <Link href="/about#frontend">Frontend engineering</Link>
            <Link href="/about#backend">Backend development</Link>
            <Link href="/about#vision">Computer Vision</Link>
            <Link href="/about#machine-learning">Machine learning</Link>
          </div>
          <Link className="publication-text-link" href="/about" data-reveal>
            About DevLogs <span aria-hidden="true">&#8594;</span>
          </Link>
        </div>
      </ScrollReveal>
    </main>
  );
}
