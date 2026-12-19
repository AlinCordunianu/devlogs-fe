# DevLogs admin workspace

The existing session authentication, Axios client (`withCredentials`), AuthContext, CSRF helper, and Cloudflare/vinext configuration are retained. No backend or migration files were changed.

## UI and routes

The local shadcn/ui components use Radix primitives, neutral dark CSS tokens, and Geist. The shell adapts dashboard-01: collapsible desktop sidebar, mobile navigation drawer, breadcrumb, and account menu with existing logout. Users keeps its reusable create/edit modal, explicit role restrictions, server pagination, and in-place refresh. Role and account status use badges; activation controls are intentionally absent.

Posts supports server pagination, dates, draft/published badges, create, edit, and confirmed delete according to the verified roles. The page number is held in the list URL and passed through editor links, so saving returns to that page. Deleting the last record on a page falls back to the previous valid page. No unsupported search, global filters, or sorting parameters are sent.

- `/admin/posts/new`
- `/admin/posts/[id]/edit?slug=the-current-slug&returnPage=0`

The edit route loads by slug and verifies the returned numeric ID. A direct ID-only URL gives a link back to the list rather than guessing an endpoint or scanning every server page. A renamed/missing slug must be reopened from the list.

## Verified backend contracts and gaps

Read-only source inspected in `C:/Users/Alin/Documents/Projects/DevLogs/devlogs-api/src/main/java/devlogs_api/`:

| Controller operation               | Request                       | Permission annotation                      |
| ---------------------------------- | ----------------------------- | ------------------------------------------ |
| GET `/api/admin/posts?page=&size=` | No filters or sort parameters | SUPERADMIN, ADMIN, CONTENT_MANAGER, VIEWER |
| POST `/api/admin/posts`            | title, slug, excerpt, content | SUPERADMIN, ADMIN, CONTENT_MANAGER         |
| PUT `/api/admin/posts/{id}`        | title, slug, excerpt, content | SUPERADMIN, ADMIN                          |
| DELETE `/api/admin/posts/{id}`     | No body                       | SUPERADMIN, ADMIN                          |
| GET `/api/posts/{slug}`            | Slug lookup                   | Public                                     |

`CreatePostRequest` and `UpdatePostRequest` require nonblank title/slug/content and limit title/slug to 255 characters. Neither DTO accepts status. `PostService` creates DRAFT records and never updates status. The UI therefore displays status read-only and sends no unsupported status field. Publishing remains unavailable. Enabling it requires an explicit validated status field/operation and corresponding service logic; authorization must be decided in the backend.

There is no admin detail-by-ID endpoint or statistics endpoint. The overview fetches at most 25 records in one request, uses the server total for total posts, and counts statuses from those records. If all records fit, those counts are complete. Otherwise labels explicitly scope counts/recent articles to loaded records. Recent items are sorted within this bounded result; there is no guarantee of globally newest records without a backend ordering contract. To provide complete totals at any size and globally recent posts, add a small aggregate endpoint and explicit ordering support (no backend change made here).

AdminPostController returns `Page<PostResponse>` with flat metadata. AdminUserController explicitly returns `PagedModel<UserResponse>` with nested `page` metadata. Posts normalizes both known Spring serializers at the service boundary. The public list remains an array. The inspected source is not proof of the currently deployed backend version.

## Article content format

New or body-edited articles store a string containing:

```html
<!--devlogs:html:v1-->
<p>Article content</p>
```

The explicit marker distinguishes this versioned HTML from legacy text, including source-code examples containing angle brackets. Unmarked content is treated as literal plain text and loaded into Tiptap as JSON text nodes. Metadata-only saves preserve the original body string exactly. Editing the body converts it to marked HTML; undoing to the original editor document preserves the original string again. No database conversion or migration runs.

The editor supports paragraphs, H1-H3, bold, italic, inline code, lists, quotes, links, code blocks, and undo/redo. Code highlighting supports JavaScript, TypeScript, Java, Python, HTML, CSS, JSON, and Bash. Tiptap uses `immediatelyRender: false`. Save is disabled until the editor is ready. Preview uses the same safe `ArticleContent` renderer intended for future published article views. The existing public homepage only renders titles and excerpts, as before; it does not yet provide a full article detail route.

Marked HTML is sanitized on editor load, serialization, and rendering with an explicit tag/attribute/scheme allowlist. Scripts, event handlers, images, styles, and unsafe URL schemes are removed. External links receive `noopener noreferrer`. Syntax highlighting decorations are not stored, only code text and its language. Do not render raw API content with `dangerouslySetInnerHTML`; use `ArticleContent`. Existing unmarked HTML-looking strings are not guessed or executed.

Navigation links and Cancel warn about unsaved changes; document unload uses the browser's built-in prompt. Same-document browser history navigation is guarded where the Navigation API supports cancellation. Browsers without that API retain link/Cancel/unload warnings, but same-document Back/Forward guarding is a remaining cross-browser limitation. There is no autosave.

Images and videos are uploaded from the editor straight to the R2 staging bucket through a presigned URL. Images (JPEG, PNG, WebP, 5 MB) are re-encoded in the browser to remove metadata; videos (MP4 or WebM, 200 MB) are uploaded unchanged and checked by the API with ffprobe. The saved HTML holds the future public address and a `data-media-id`; the editor and preview load the file through `/api/admin/media/{id}/content`. The toolbar buttons open a picker of published media, with an option to upload a new file. `/admin/media` lists the same published media. Publishing an article copies its files to the public bucket.

## Verification

```sh
npm run typecheck
npm run lint
npm run build
npm run build:vinext
npm test
npm run test:e2e
```

The typecheck script regenerates Next route types before TypeScript. This is necessary because vinext also writes `.next/types`, using a different route declaration format. Run the two builds sequentially. Browser tests start/reuse localhost:3000 and use installed Edge in headless mode. API fixtures are isolated test data and validate HTTP methods, DTO bodies, and CSRF headers. They do not verify the live backend, real session cookies, database persistence, or a deployed Worker.

References: [shadcn dashboard-01](https://ui.shadcn.com/blocks/dashboard), [shadcn manual integration](https://ui.shadcn.com/docs/installation/manual), [Tiptap Next.js setup](https://tiptap.dev/docs/editor/getting-started/install/nextjs).

## File inventory

Modified: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/admin/layout.tsx`, `src/app/admin/page.tsx`, `src/app/admin/posts/page.tsx`, `src/app/admin/users/page.tsx`, `src/components/admin/AdminSidebar.tsx`, `src/components/admin/UserForm.tsx`, `src/components/admin/UsersTable.tsx`, `src/components/admin/PostsTable.tsx`, `src/components/admin/userPermissions.ts` (formatting only), `src/services/posts.ts`, `package.json`, `package-lock.json`, `.gitignore`, `eslint.config.mjs`, and `README.md`.

Created: `components.json`; the two editor route pages under `src/app/admin/posts/new/` and `src/app/admin/posts/[id]/edit/`; `PostForm`, `PostEditorPage`, `ResourceState`, `StatusBadge`, and `TablePagination` under `src/components/admin/`; `src/components/editor/RichTextEditor.tsx`; `src/components/articles/ArticleContent.tsx`; `src/lib/{utils,api-error,post-permissions,article-content}.ts`; `src/hooks/use-unsaved-changes.ts`; `playwright.config.ts`; `tests/admin.spec.ts`; `tests/article-content.test.mjs`; and this document.

Official shadcn components added under `src/components/ui/`: button, input, textarea, badge, table, card, dialog, dropdown-menu, and sheet. Unused generated components were removed. No backend or database files were edited.

Dependencies added: `@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/extension-code-block-lowlight`, `lowlight`, `highlight.js`, `sanitize-html`, `radix-ui`, `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react`, and `tw-animate-css`. Development dependencies: `@types/sanitize-html`, `@playwright/test`, and `prettier`.

## Results from this implementation session

- All 11 Playwright browser scenarios passed against mocked APIs in headless Edge. This includes login/logout wiring, redirects, CSRF headers, user create/edit/cancel, submission locking, session/error responses, role restrictions, pagination, deletion confirmation/page fallback, article creation/editing/preview/code highlighting/round-trip, legacy text preservation, cached-route resets, unsaved link/history navigation, and mobile navigation/dialog focus.
- Both content unit tests passed: XSS/scheme sanitization and legacy-text/slug behavior.
- A read-only live GET `/api/posts` returned HTTP 200, an array of 6 posts, all with plain-text bodies. No real CMS records were created, edited, or deleted by tests.
- The authenticated live backend, real cookie/session expiration, database write persistence, Safari/Firefox, and deployed Worker runtime were not verified. Test fixtures verify frontend behavior, not backend integration.
- The existing `cf` dependency reports that this machine's Node 22.22.2 is below its supported version range; builds ran without changing that dependency or the Worker configuration.

Final checks: `npm run typecheck`, `npm run lint`, `npm run build`, `npm run build:vinext`, and `npm test` all exited successfully. ESLint finished without warnings or errors after excluding generated outputs. The final complete browser run passed all 11 scenarios; the mobile screenshot/focus scenario also passed separately with animations disabled for final visual inspection. The vinext build emitted nonfatal import-optimization, sourcemap, chunk-size, and route-classification notices. No deployment was performed.

## vinext development runtime follow-up

The Posts server pages import LoadingState, whose module imports Button. Button and Badge import the Radix barrel, so both explicitly declare `"use client"` to keep Radix context initialization out of the RSC environment. Without that boundary, the vinext development worker returned HTTP 500 with `import_react_react_server.createContext is not a function`. AuthContext already had the correct directive and was not changed.

The editor also requires explicit development prebundling of `sanitize-html` and its nested `sanitize-html > postcss` dependency. This is configured in `vite.config.ts`; the Cloudflare plugin and Worker configuration remain intact. No dependencies were added for these fixes.

Playwright accepts `PLAYWRIGHT_BASE_URL=http://localhost:3001` to exercise the actual vinext runtime instead of the default Next dev server. The mocked API CORS fixtures follow the request origin. Login/logout, the user modal, and the full rich-text create/edit/save/reload scenario passed on vinext after the fixes. Requests to the Posts list, new editor, edit editor, and Users pages returned HTTP 200 after restarting the worker. These checks still use mocked authenticated API responses, not real CMS writes.
