import Image from "next/image";

export function BrandLogo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <Image
      src={
        compact
          ? "/branding/devlogs-icon.png"
          : "/branding/devlogs-wordmark.png"
      }
      width={compact ? 1254 : 2172}
      height={compact ? 1254 : 724}
      alt={
        compact ? "DevLogs D underscore icon" : "DevLogs underscore wordmark"
      }
      className={className}
      // Serve the supplied transparent PNGs directly on Next.js and Cloudflare.
      unoptimized
    />
  );
}
