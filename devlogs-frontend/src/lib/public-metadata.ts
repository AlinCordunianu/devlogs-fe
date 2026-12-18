import type { Metadata } from "next";
import { publicSiteUrl } from "./public-site";

export function publicationMetadata(
  title: string | undefined,
  description: string,
  path: string,
): Metadata {
  const url = publicSiteUrl(path);
  const image = publicSiteUrl("/devlogs-og.png");
  const socialTitle = title
    ? `${title} | DevLogs`
    : "DevLogs - Build. Break. Understand.";
  return {
    title: title ?? { absolute: socialTitle },
    description,
    ...(url ? { alternates: { canonical: url } } : {}),
    openGraph: {
      type: "website",
      siteName: "DevLogs",
      title: socialTitle,
      description,
      ...(url ? { url } : {}),
      ...(image
        ? {
            images: [
              {
                url: image,
                width: 1200,
                height: 630,
                alt: "DevLogs. Build. Break. Understand.",
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: socialTitle,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}
