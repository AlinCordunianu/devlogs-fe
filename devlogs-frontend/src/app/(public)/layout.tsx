import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";
import { PublicNavigation } from "@/components/public/PublicNavigation";
import { PORTFOLIO_URL, SITE_DESCRIPTION } from "@/lib/public-site";
import { publicationMetadata } from "@/lib/public-metadata";
import "./public.css";

export const metadata: Metadata = {
  ...publicationMetadata(undefined, SITE_DESCRIPTION, "/"),
  title: {
    default: "DevLogs - Build. Break. Understand.",
    template: "%s | DevLogs",
  },
  // Each page supplies its own canonical URL; avoid inheriting the homepage URL.
  alternates: {},
};

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="public-site">
      <a href="#publication-content" className="publication-skip">
        Skip to content
      </a>
      <header className="publication-header publication-container">
        <Link
          href="/"
          className="publication-wordmark"
          aria-label="DevLogs home"
        >
          <BrandLogo className="publication-brand-image" />
        </Link>
        <Suspense
          fallback={
            <nav aria-label="Main navigation">
              <Link href="/articles">Articles</Link>
            </nav>
          }
        >
          <PublicNavigation />
        </Suspense>
      </header>
      {children}
      <footer className="publication-footer publication-container">
        <div>
          <Link className="footer-wordmark" href="/" aria-label="DevLogs home">
            <BrandLogo className="publication-brand-image" />
          </Link>
          <p>Notes from the work. Understanding through making.</p>
        </div>
        <div className="publication-footer-links">
          <Link href="/articles">Articles</Link>
          <Link href="/about">About</Link>
          <a href={PORTFOLIO_URL}>Main portfolio &#8599;</a>
        </div>
        <p className="publication-colophon">
          Built with curiosity. Written from experience.
        </p>
      </footer>
    </div>
  );
}
