"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function PublicNavigation() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main navigation" className="publication-nav">
      {[
        { href: "/", label: "Home" },
        { href: "/articles", label: "Articles" },
        { href: "/about", label: "About" },
      ].map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={
            (href === "/" ? pathname === href : pathname.startsWith(href))
              ? "page"
              : undefined
          }
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
