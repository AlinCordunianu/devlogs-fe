"use client";

import { useRef, type ReactNode } from "react";
import { gsap, usePresentationMotion } from "./usePresentationMotion";

export function HeroReveal({ children }: { children: ReactNode }) {
  const scope = useRef<HTMLDivElement>(null);

  usePresentationMotion(scope, (root, markRevealed) => {
    const words = root.querySelectorAll<HTMLElement>("[data-hero-word]");
    const description = root.querySelector("[data-hero-description]");
    const action = root.querySelector("[data-hero-action]");
    const video = root.querySelector("[data-hero-video]");
    const timeline = gsap.timeline({
      defaults: { ease: "power2.out" },
      onStart: markRevealed,
    });

    timeline.fromTo(
      words,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.6, stagger: 0.12 },
      0,
    );
    if (description)
      timeline.fromTo(
        description,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.45 },
        0.2,
      );
    if (action)
      timeline.fromTo(
        action,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.45 },
        0.32,
      );
    if (video)
      timeline.fromTo(
        video,
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.6 },
        0.42,
      );
    const targets = [...words, description, action, video].filter(
      (target) => target !== null,
    );
    timeline.set(targets, { clearProps: "opacity,transform" });
    return timeline;
  });

  return (
    <div ref={scope} className="presentation-hero-motion" data-motion="hero">
      {children}
    </div>
  );
}
