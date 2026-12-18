"use client";

import { useRef, type RefObject } from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

export { gsap };

/** Visible HTML is the baseline; only the initialized, scoped effect adds motion. */
export function usePresentationMotion(
  scope: RefObject<HTMLElement | null>,
  animate: (
    root: HTMLElement,
    markRevealed: () => void,
  ) => gsap.core.Animation | undefined,
  dependencies: unknown[] = [],
) {
  const revealed = useRef(false);

  useGSAP(
    () => {
      const root = scope.current;
      if (!root) return;
      const media = gsap.matchMedia();

      media.add(
        {
          animate: "(prefers-reduced-motion: no-preference)",
          reduce: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          if (context.conditions?.reduce) {
            revealed.current = true;
            return;
          }
          if (revealed.current) return;

          try {
            // matchMedia records timelines and ScrollTriggers in its own context.
            const animation = animate(root, () => {
              revealed.current = true;
            });
            const finishOnFocus = () => {
              revealed.current = true;
              animation?.totalProgress(1);
              animation?.scrollTrigger?.kill();
            };
            root.addEventListener("focusin", finishOnFocus);
            return () => root.removeEventListener("focusin", finishOnFocus);
          } catch {
            // A failed enhancement must never leave server-rendered content hidden.
            context.revert();
          }
        },
        root,
      );

      return () => media.revert();
    },
    { scope, dependencies, revertOnUpdate: true },
  );
}
