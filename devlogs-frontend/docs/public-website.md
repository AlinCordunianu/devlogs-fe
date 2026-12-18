# DevLogs public website

## What is implemented

Public pages live in the `(public)` App Router group. The previous root `src/app/page.tsx` was replaced by the group's homepage. Its layout, navigation, footer, colors, borders, and typography are isolated from the admin dashboard. AuthContext, existing admin components/routes, user management, backend services for admin writes, and the Cloudflare configuration were not changed.

- `/`: requested headline, introduction, article link, static Build / Break / Understand visual slot, latest published summaries, topics, and footer.
- `/articles`: editorial archive structure, URL search-parameter parsing, loading and unavailable states, explicitly disabled search/pagination controls until the backend supports them.
- `/articles/[slug]`: server-fetched published article, title, excerpt, creation date, reading estimate, generated TOC with unique heading anchors, responsive TOC layout, highlighted code with copy controls, safe rich-text/media rendering, metadata, and unavailable/not-found handling.
- `/about`: project introduction, four topic areas, and the supplied portfolio link: https://www.alincordunianu.ro.

The original `ArticleContent` and admin Preview remain unchanged. The new `PublicArticleContent` component and its scoped `public-article.css` can be reused for a later preview migration. Its pure content model handles sanitization, heading IDs, reading time, code highlighting, and media URL checks. Its only interactive child is the copy control. No R2, uploads, Remotion, Redux, mock functional articles, or new authentication system were introduced.

## Verified API contracts and required backend work

Read-only Spring sources inspected in `C:/Users/Alin/Documents/Projects/DevLogs/devlogs-api/src/main/java/devlogs_api/`: `controller/PostController.java`, `service/PostService.java`, and `dto/PostResponse.java`.

| Existing operation      | Actual behavior                                               | Frontend use                                                                                                                 |
| ----------------------- | ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| GET `/api/posts`        | Complete unpaginated array from `findAll()`, including drafts | Bounded homepage bridge only; filter/validate on the server, sort by creation date, return at most three published summaries |
| GET `/api/posts/{slug}` | Slug lookup without a published-status condition              | Server-side status gate before page content or metadata                                                                      |

The existing list does not accept verified global search, pagination, or sorting parameters. Passing `page`, `size`, `status`, or `q` to it would invent behavior. The archive therefore does not call that endpoint, paginate a local subset, claim an empty complete archive, or show pretend result counts. Search and pagination are genuinely unavailable, not implemented features.

Required backend capability: a public published-only paginated collection with stable ordering (creation/publication date plus ID), defined global query behavior, and explicit pagination metadata. A future adapter can then wire the existing archive query/UI. The backend should also return 404 for draft slug requests. The existing API itself still exposes drafts directly; frontend filtering cannot fix that backend policy. No backend files or migrations were modified.

`PostResponse` has no cover image, author, or publication timestamp. List entries use a neutral code-shaped cover fallback, and dates come from `createdAt`. A later cover/media DTO can replace the fallback. No unsupported response fields are assumed.

The homepage bridge refuses more than 100 legacy records or a response over 2 MiB instead of silently truncating an incomplete list. Requests time out after seven seconds. Exceeding these limits produces an unavailable state; a proper bounded public collection endpoint is the long-term replacement.

## Publication and content safety

`public-posts.ts` is guarded with `server-only`, uses server fetch with `cache: "no-store"`, and never forwards user cookies or authorization headers. It does not call an admin endpoint. Only records with exact `PUBLISHED` status and valid DTO fields leave the service. Homepage props contain only published summaries, never full bodies or draft records. Slug responses are checked against the requested slug and publication status before metadata generation. New requests recheck status; there is no persistent content cache that keeps an unpublished article public.

Unknown/draft slugs render the same unavailable/not-found view and no-index metadata. With App Router streaming, an already-streaming response may have HTTP 200 while rendering the not-found boundary; no article content is included. The Spring endpoint should enforce true 404 semantics before returning a draft.

The current article format is preserved: unmarked strings render as literal text, including angle-bracket code; only the `<!--devlogs:html:v1-->` format is interpreted as HTML. Marked content is sanitized before parsing into a React element tree. Only supported tags and explicit attributes are rendered; scripts, event handlers, styles, iframes, SVG, data URLs, and unsafe URL schemes are removed. Heading IDs are regenerated with a prefix and duplicate handling. Code is highlighted as text, and generated highlight spans receive a second allowlist pass. Unknown languages remain escaped plain code.

Body images use sanitized HTTP(S) or root-relative URLs, lazy loading, responsive sizing, and bounded numeric dimensions. Video markup is ready for future MP4/WebM URLs and uses native controls, `playsInline`, and `preload="none"`; autoplay and arbitrary attributes are discarded. There is no upload or storage integration. The current editor still does not author media.

## Configuration and sharing

- `DEVLOGS_API_URL`: optional private server API origin. Falls back to the existing `NEXT_PUBLIC_API_URL`.
- `DEVLOGS_SITE_URL`: canonical public website origin for canonical URLs and absolute Open Graph/share-image URLs. Set this to the real publication domain before deployment. The portfolio domain is not assumed to be the publication domain.
- `public/devlogs-og.png`: original 1200 by 630 share artwork rendered from the publication's typography/colors. Pages supply individual titles/descriptions and article metadata; no draft-derived metadata is emitted.

Without a configured publication origin, canonical/absolute share URLs are omitted rather than inventing a deployment domain. Social cards use a text summary until a valid image URL can be formed.

## Design and review

Direction: `type-only-statement`, seed `2032300607`, adapted to the requested Dark Technical brief. No redraws. The Build / Break / Understand loop becomes both the headline hierarchy and a static reserved motion diagram. No stock photographs, sampled article content, or false product screenshots are used. The share artwork is original code-rendered branding and needs no third-party image credit.

User-requested fine borders, technical grid, restrained gradients, and no implemented animation override the skill's defaults against these devices and its image/motion quotas. These specific exceptions were recorded for inspection. Desktop/tablet/phone hero measurements are two lines at each width, using Geist at 120, 66, and about 50 pixels respectively. The final homepage inspection passed with zero findings after refining the scale and diagram caption hierarchy.

Screenshot critique: design 8/10, usability 8/10, creativity 7/10, content 6/10 (weighted 7.6/10). The remaining content limit is real: the archive cannot function globally until the backend contract exists, and no mock publication is substituted to fill it. Future motion occupies the reserved slot; it is not a decorative loading dependency. Reduced-motion users get the same readable static layout.

## Files and dependencies

Created: public route group pages/layout/styles/loading/error/not-found files; `src/components/public/{PublicNavigation,ArticleList,MotionStage}.tsx`; `src/components/articles/{PublicArticleContent,PublicCodeBlock}.tsx` and `public-article.css`; `src/lib/{public-post-data,public-article,public-site,public-metadata}.ts`; `src/services/public-posts.ts`; the PNG share image; `playwright.public.config.ts`; `tests/public.spec.ts`; `tests/fixtures/public-api.mjs`; and this document.

Modified: `package.json`, `package-lock.json`, `.gitignore`, `playwright.config.ts` (keeps the admin suite separate from fixture-dependent public tests), and `README.md`. Removed: the old root homepage, replaced by `(public)/page.tsx`. Existing admin UI files, shared global CSS, root layout, AuthContext, and backend files remain unchanged.

Added direct dependencies: `server-only`, `htmlparser2`, and `domhandler`. The latter two were already transitive dependencies of the existing sanitizer; declaring them directly makes the renderer's imports explicit. Existing shadcn/Radix, sanitize-html, highlight.js, and Playwright are reused.

## Verification commands

```sh
npm run typecheck
npm run lint
npm run build
npm run build:vinext
npm test
npm run test:e2e
npm run test:e2e:public
```

The public browser suite launches an isolated API fixture on loopback port 3109 and a Next dev server on 3000. It does not create or publish real CMS articles. The existing admin suite remains independently runnable. Do not run two Next servers or the two browser suites concurrently in the same checkout.

Browser scenarios cover server-side data loading without forwarded credentials, absent draft fields in raw HTML and metadata, draft/missing pages, no-index behavior, publication-status changes, TOC IDs, highlighting, clipboard behavior, sanitization, responsive media, canonical/share metadata, legacy text, archive capability gaps, upstream failure/size guards, portfolio link, and three viewport widths. Direct live vinext checks verified the three public index pages and two existing unpublished article URLs without displaying draft data. Deployed Workers, real publishing (not supported by the current backend), R2/media uploads, and future motion are not verified or implemented.

Final local results: TypeScript, ESLint, Next production build, vinext production build, two content tests, eleven admin browser tests, and seven public browser tests passed. vinext still emits tooling warnings about sourcemaps, barrel optimization, chunk sizes, and route classification. Its live Worker runtime exposed an unsupported `redirect: "error"` fetch option; public requests now use `manual` and reject non-success responses without following redirects. The live homepage correctly displays the empty published collection from the current backend.
