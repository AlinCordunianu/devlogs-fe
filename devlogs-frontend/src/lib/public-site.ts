export const PORTFOLIO_URL = "https://www.alincordunianu.ro";
export const SITE_DESCRIPTION =
  "Engineering experiments, technical deep dives, and lessons learned. Notes on frontend, backend, Computer Vision, and machine learning.";

export function publicSiteUrl(path = "/"): string | undefined {
  const configured = process.env.DEVLOGS_SITE_URL;
  if (!configured) return undefined;
  try {
    const base = new URL(configured);
    if (!["https:", "http:"].includes(base.protocol)) return undefined;
    return new URL(path, base.origin).href;
  } catch {
    return undefined;
  }
}
