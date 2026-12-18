"use client";

import { useRef, type HTMLAttributes } from "react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { gsap, usePresentationMotion } from "./usePresentationMotion";

type ScrollRevealProps = HTMLAttributes<HTMLElement> & {
  as?: "div" | "section" | "header" | "nav";
  mode?: "scroll" | "load";
  /** Targets are always queried inside this instance; never use a page selector. */
  selector?: string;
  stagger?: number;
  delay?: number;
  duration?: number;
};

export function ScrollReveal({
  as = "div",
  mode = "scroll",
  selector = "[data-reveal]",
  stagger = 0.08,
  delay = 0,
  duration = 0.55,
  children,
  ...props
}: ScrollRevealProps) {
  const scope = useRef<HTMLElement>(null);

  usePresentationMotion(
    scope,
    (root, markRevealed) => {
      const targets = root.querySelectorAll<HTMLElement>(selector);
      if (!targets.length) return;
      if (mode === "scroll") gsap.registerPlugin(ScrollTrigger);

      return gsap.fromTo(
        targets,
        { opacity: 0, y: 16 },
        {
          opacity: 1,
          y: 0,
          stagger,
          delay,
          duration,
          ease: "power2.out",
          onStart: markRevealed,
          clearProps: "opacity,transform",
          ...(mode === "scroll"
            ? { scrollTrigger: { trigger: root, start: "top 85%", once: true } }
            : {}),
        },
      );
    },
    [mode, selector, stagger, delay, duration],
  );

  const Tag = as;
  return (
    <Tag
      {...props}
      ref={(node) => {
        scope.current = node;
      }}
      data-motion={mode}
    >
      {children}
    </Tag>
  );
}
