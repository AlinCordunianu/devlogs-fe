"use client";

import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type VideoHTMLAttributes,
} from "react";
import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// How long the button stays up after a tap while the video plays.
const TAP_REVEAL_MS = 2000;

type Props = Pick<
  VideoHTMLAttributes<HTMLVideoElement>,
  "src" | "poster" | "title" | "width" | "height"
> & { children?: ReactNode };

/** There is no standard way to ask, so each browser's own hint is read. */
function hasAudioTrack(video: HTMLVideoElement): boolean {
  const hints = video as HTMLVideoElement & {
    mozHasAudio?: boolean;
    audioTracks?: { length: number };
    webkitAudioDecodedByteCount?: number;
  };
  return Boolean(
    hints.mozHasAudio ||
    hints.audioTracks?.length ||
    hints.webkitAudioDecodedByteCount,
  );
}

/** The player readers see. The editor keeps the browser's own controls. */
export function ArticleVideoPlayer({
  title,
  width,
  children,
  ...video
}: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const hideTimer = useRef<number>(undefined);
  const touch = useRef(false);
  const [playing, setPlaying] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [tapped, setTapped] = useState(false);
  const [audio, setAudio] = useState(false);
  const [muted, setMuted] = useState(false);
  const visible = !playing || hovering || tapped;
  const label = title ? `: ${title}` : "";

  const detectAudio = () => {
    if (ref.current && hasAudioTrack(ref.current)) setAudio(true);
  };

  useEffect(() => {
    // The metadata may have loaded before React attached its listeners.
    const frame = requestAnimationFrame(detectAudio);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(hideTimer.current);
    };
  }, []);

  const reveal = () => {
    window.clearTimeout(hideTimer.current);
    setTapped(true);
    hideTimer.current = window.setTimeout(
      () => setTapped(false),
      TAP_REVEAL_MS,
    );
  };

  const toggle = () => {
    const element = ref.current;
    if (!element) return;
    if (touch.current) reveal();
    // play() is rejected if the source fails; the button then stays on Play.
    if (element.paused) element.play().catch(() => {});
    else element.pause();
  };

  return (
    <div
      className="relative mx-auto w-full"
      style={{ maxWidth: width ? Number(width) : undefined }}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovering(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setHovering(false);
      }}
      onPointerDown={(event) => {
        touch.current = event.pointerType === "touch";
      }}
      // A keyboard press is not a tap.
      onKeyDown={() => {
        touch.current = false;
      }}
    >
      <video
        {...video}
        ref={ref}
        width={width}
        title={title}
        aria-label={title || undefined}
        playsInline
        preload="metadata"
        // The browser menu would bring back its controls and full screen.
        onContextMenu={(event) => event.preventDefault()}
        className="block h-auto w-full"
        // A tap only brings the button back; a mouse click plays or pauses.
        onClick={() => (touch.current && playing ? reveal() : toggle())}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
        onLoadedMetadata={detectAudio}
        // Chrome only knows about audio once it has decoded some.
        onTimeUpdate={detectAudio}
      >
        {children}
        <p>Your browser does not support this video.</p>
      </video>
      <Button
        type="button"
        variant="ghost"
        aria-label={`${playing ? "Pause" : "Play"} video${label}`}
        onClick={toggle}
        className={cn(
          "absolute top-1/2 left-1/2 size-16 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black text-white transition-opacity duration-300 hover:bg-black hover:text-white motion-reduce:transition-none dark:hover:bg-black [&_svg:not([class*='size-'])]:size-7",
          visible
            ? "opacity-75"
            : "pointer-events-none opacity-0 focus-visible:opacity-75",
        )}
      >
        {playing ? (
          <Pause className="fill-current" />
        ) : (
          <Play className="ml-1 fill-current" />
        )}
      </Button>
      {audio && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`${muted ? "Unmute" : "Mute"} video${label}`}
          onClick={() => {
            if (ref.current) ref.current.muted = !ref.current.muted;
          }}
          className="absolute right-2 bottom-2 rounded-full bg-black/60 text-white hover:bg-black/80 hover:text-white dark:hover:bg-black/80"
        >
          {muted ? <VolumeX /> : <Volume2 />}
        </Button>
      )}
    </div>
  );
}
