# Public presentation motion

The homepage, About page, and `/articles` listing retain their Server Components, content, typography, line breaks, data fetching and semantic layout. The shared public layout imports no motion code. Individual article pages (`/articles/[slug]`), login, admin, editor, API/authentication, and `AmbientVideo` source files are unchanged.

## Components and ownership

- `src/components/motion/usePresentationMotion.ts`: `useGSAP` with a ref scope and `gsap.matchMedia`. All timelines, ScrollTriggers, focus listeners and media-query handlers are reverted or removed on cleanup. Reduced motion creates no tweens or ScrollTrigger instances. Switching to reduced motion restores the visible CSS baseline; switching back does not replay revealed content. Keyboard focus finishes an active reveal immediately.
- `src/components/motion/HeroReveal.tsx`: a layout-neutral client wrapper around server-rendered hero content. Whole words reveal from y=20, opacity=0 over 0.6 seconds, staggered by 0.12 seconds. Description starts at 0.20s, action at 0.32s, and the outer video wrapper at 0.42s (y=12, duration=0.6s). Playback logic and media assets are untouched.
- `src/components/motion/ScrollReveal.tsx`: a reusable semantic wrapper (`div`, `section`, or `header`). Defaults: scoped `[data-reveal]` targets, y=16, opacity=0, duration=0.55s, stagger=0.08s, `power2.out`, start `top 85%`, once only. Supports `mode="load"`, optional scoped selector, duration, delay and stagger; use `stagger={0}` to disable staggering.
- Latest article rows receive their own wrapper inside the existing async `LatestArticles` component. This lets the animation initialize with the actual streamed rows, independently of the section header, without a MutationObserver, client fetch, publication/filtering change, pagination change or fetching delay. Rows use a 0.1s stagger and 0.5s duration.
- Topic labels reveal as one group. About sections reveal as groups rather than creating a ScrollTrigger for each small element.
- `src/app/(public)/public.css`: presentation-page selectors add 180ms color transitions and 3px arrow movement. Arrow movement is enabled only when motion is allowed. No CSS rule hides reveal content by default.

Future Server Components can pass server-rendered children into the primitive:

```tsx
<ScrollReveal as="section" aria-labelledby="section-title">
  <h2 id="section-title" data-reveal>Section title</h2>
  <p data-reveal>Server-rendered content remains visible without GSAP.</p>
</ScrollReveal>
```

Do not mark a parent and its children as independent reveal targets, and do not import these wrappers into the shared layout, individual article pages, or admin routes.

## Article listing extension

The `/articles` heading and description use the same load reveal as About. Resolved article rows use a single scoped wrapper with a 0.1s stagger and 0.5s duration; pagination reveals separately as a semantic `nav`. Empty/unavailable states also reveal as groups. Wrappers mount inside the existing async result component, and result-page keys give each newly paginated result set a fresh entrance without replaying on scroll. API calls, publication filtering, redirects, pagination links, and the shared `ArticleList` are unchanged. Hover transitions are scoped to `.articles-page`, so article detail pages receive none of the new effects. No dependencies were added for this extension.

Extension validation: lint, TypeScript, all four unit tests, Next.js production build, and vinext/Cloudflare build pass. `npx playwright test --config=playwright.motion.config.ts public.spec.ts motion.spec.ts` passes all 23 tests (14 public, nine motion), including nine-row/three-page pagination, reduced motion at 1440/768/390px, and navigation into an unanimated article detail page. Screenshots are `test-results/motion-articles-{width}.png`. An SHA-256 audit confirms the other 66 existing source files, including every `/articles/[slug]` file, are unchanged. The pre-existing no-JavaScript Suspense limitation below also applies to streamed listing results; this extension does not change that data-rendering architecture.

## Progressive enhancement

Server HTML and CSS show all content at rest. Only an initialized GSAP effect applies transient opacity/transform values. Initialization failures revert their context. Successful reveals clear inline opacity/transform properties. No React state updates, continuous animation loops, width/height animations, parallax, global selector queries, or new animation libraries are used.

Next 16 retains inactive routes inside React Activity boundaries. The motion context reverts when those effects deactivate, even if the route's hidden DOM stays cached. The component remembers completed entrances to avoid replaying on a cached return.

**Existing no-JavaScript limitation:** the homepage's dynamic article rows are streamed by Next/React inside a hidden Suspense transport container, then inserted by framework JavaScript. Without JavaScript the static homepage and all About content remain visible, but those existing streamed rows do not become visible. Preserving the requested Suspense/data-fetching architecture means this framework behavior is not changed by the motion work. The no-JavaScript test verifies the static presentation content and absence of GSAP hiding, not hydration of streamed data.

## Dependencies

Added `gsap` 3.15.1 (`^3.15.1`) and `@gsap/react` 2.1.2 (`^2.1.2`), including the npm lockfile update. No other animation library was added. GSAP's React and media-query lifecycle guidance is documented at https://gsap.com/resources/React/ and https://gsap.com/docs/v3/GSAP/gsap.matchMedia()/.

## Initial implementation verification

- `npm run lint`: pass.
- `npm run typecheck`: pass.
- `npm test`: all four existing unit tests pass.
- `npm run build`: Next.js production build passes.
- `npm run build:vinext`: vinext/Cloudflare production build passes, with toolchain import-optimization/source-map warnings. No deployment was performed.
- `npx playwright test --config=playwright.motion.config.ts`: 29 of 32 pass: all 14 public tests, all seven motion tests, and eight admin tests pass. Three existing admin article-editing tests fail in untouched code: rich content on edit/reload, legacy content editing, and the ID-only edit warning. Their browser traces are in `test-results/admin-*`. These tests do not load the presentation motion components, and the source audit confirms the admin/editor files are unchanged.
- Motion tests measure ordered word entrances, row staggering and persistence, live reduced-motion changes, readable static HTML with JavaScript disabled, hash-linked About sections, effect cleanup across cached navigation, overflow at 1440/768/390px, and hero-associated layout shift below 0.01. Existing tests cover autoplay, centered control behavior, keyboard/touch playback, offscreen/background pausing, reduced-motion video, article data safety and pagination.
- Visual inspection of desktop/tablet/phone homepage and About screenshots preserves the existing design. Final screenshots also wait for section entrances to settle.

The test config isolates Next at port 3010 with the existing read-only fixture API at 3109. `MOTION_E2E_RUNTIME=vinext` selects port 3011, provided no other vinext dev server owns the project lock. An existing user-owned vinext process at port 3001 was preserved; a separate read-only browser smoke check was used for that process rather than stopping or reconfiguring it.

An SHA-256 source audit found only the intended three existing source files changed (`page.tsx`, `about/page.tsx`, and `public.css`); the other 63 pre-existing source files are unchanged. All other additions are the motion primitives, tests/configuration, this note, and dependency metadata.
