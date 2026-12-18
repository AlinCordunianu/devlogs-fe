"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

type AmbientVideoProps = {
  src: string;
  poster: string;
  className?: string;
  "aria-label"?: string;
};

export function AmbientVideo({
  src,
  poster,
  className,
  "aria-label": label = "Ambient animation",
}: AmbientVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const toggleRef = useRef<(() => void) | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let manuallyPaused = false;
    let disposed = false;
    let attempt = 0;
    video.muted = true;

    const sync = () => setPlaying(!video.paused && !video.ended);
    const pause = () => {
      attempt++;
      video.autoplay = false;
      video.pause();
      sync();
    };
    const play = async (manual = false) => {
      if (
        disposed ||
        document.hidden ||
        !visible ||
        manuallyPaused ||
        (!manual && motion.matches)
      )
        return;
      const current = ++attempt;
      video.autoplay = !motion.matches;
      try {
        await video.play();
        if (
          disposed ||
          current !== attempt ||
          document.hidden ||
          !visible ||
          manuallyPaused
        ) {
          // A pause or visibility change may happen while play() is pending.
          if (disposed || document.hidden || !visible || manuallyPaused)
            video.pause();
          return;
        }
        sync();
      } catch {
        if (!disposed && current === attempt) {
          video.autoplay = false;
          sync();
        }
      }
    };
    const reconcile = () => {
      if (document.hidden || !visible || motion.matches || manuallyPaused)
        pause();
      else void play();
    };
    toggleRef.current = () => {
      if (!video.paused) {
        manuallyPaused = true;
        pause();
      } else {
        manuallyPaused = false;
        void play(true);
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      reconcile();
    });
    observer.observe(video);
    for (const event of ["play", "pause", "ended", "error"])
      video.addEventListener(event, sync);
    motion.addEventListener("change", reconcile);
    document.addEventListener("visibilitychange", reconcile);

    return () => {
      disposed = true;
      attempt++;
      observer.disconnect();
      motion.removeEventListener("change", reconcile);
      document.removeEventListener("visibilitychange", reconcile);
      for (const event of ["play", "pause", "ended", "error"])
        video.removeEventListener(event, sync);
      toggleRef.current = null;
      video.autoplay = false;
      video.pause();
    };
  }, [src]);

  return (
    <div
      className={cn(
        "group relative isolate aspect-video w-full overflow-hidden rounded border border-white/10 bg-[#101416] md:aspect-[4/1]",
        className,
      )}
    >
      <video
        ref={videoRef}
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={label}
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <button
        type="button"
        aria-label={playing ? "Pause video" : "Play video"}
        onClick={() => toggleRef.current?.()}
        className={cn(
          "absolute left-1/2 top-1/2 z-10 flex size-[52px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-[#101416]/60 text-white backdrop-blur-sm transition-[opacity,scale] duration-200 ease-out hover:bg-[#101416]/75 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white motion-reduce:transition-none motion-reduce:scale-100",
          playing
            ? "scale-95 opacity-0 group-hover:scale-100 group-hover:opacity-100 group-focus-within:scale-100 group-focus-within:opacity-100 [@media(hover:none)]:scale-100 [@media(hover:none)]:opacity-100 [@media(pointer:coarse)]:scale-100 [@media(pointer:coarse)]:opacity-100"
            : "scale-100 opacity-100",
        )}
      >
        {playing ? (
          <Pause className="size-5" aria-hidden="true" />
        ) : (
          <Play className="size-5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
