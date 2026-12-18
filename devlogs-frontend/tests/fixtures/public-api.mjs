import { createServer } from "node:http";

const rich =
  '<!--devlogs:html:v1--><p>Real engineering ideas, in a test fixture.</p><h2>Data and decisions</h2><p>A useful <a href="https://example.com" onclick="alert(1)">reference</a>.</p><pre><code class="language-javascript">const answer = 42;\nconsole.log(answer);</code></pre><h2>Data and decisions</h2><h3>Next experiment</h3><script>window.__xss=1</script><img src="javascript:alert(1)" onerror="window.__xss=1" alt="Unsafe"><figure><img src="/test-image.svg" alt="Experiment diagram" width="640" height="320"><figcaption>A diagram.</figcaption></figure><video src="/future.mp4" autoplay onplay="alert(1)"></video>';
const published = {
  id: 1,
  title: "Published engineering note",
  slug: "published-note",
  excerpt: "A published explanation.",
  content: rich,
  status: "PUBLISHED",
  createdAt: "2026-11-10T10:00:00Z",
  updatedAt: "2026-11-11T10:00:00Z",
  publishedAt: "2026-11-12T10:00:00Z",
  author: {
    id: 1,
    firstName: "Alin",
    lastName: "Cordunianu",
    email: "PRIVATE_EMAIL_MUST_NEVER_RENDER",
  },
};
const draft = {
  ...published,
  id: 2,
  slug: "secret-draft",
  title: "DRAFT_TITLE_MUST_NEVER_RENDER",
  excerpt: "DRAFT_EXCERPT_MUST_NEVER_RENDER",
  content: "DRAFT_BODY_MUST_NEVER_RENDER",
  status: "DRAFT",
  createdAt: "2026-11-16T10:00:00Z",
};
let mode = "normal";
let requests = [];
const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1:3109");
  const json = (data, status = 200) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(data));
  };
  if (url.pathname === "/__health") return json({ ready: true });
  if (url.pathname === "/__state" && req.method === "POST") {
    let text = "";
    for await (const part of req) text += part;
    mode = JSON.parse(text || "{}").mode ?? "normal";
    requests = [];
    return json({ mode });
  }
  if (url.pathname === "/__requests") return json(requests);
  requests.push({
    path: url.pathname,
    search: url.search,
    cookie: req.headers.cookie ?? null,
    authorization: req.headers.authorization ?? null,
  });
  if (url.pathname === "/api/posts/page") {
    if (mode === "offline") return json({}, 503);
    const page = Math.max(0, Number(url.searchParams.get("page")) || 0);
    const size = Number(url.searchParams.get("size")) || 9;
    const legacy = {
      ...published,
      id: 3,
      slug: "legacy-note",
      title: "Legacy plain text note",
      publishedAt: null,
      author: null,
    };
    let posts =
      mode === "many"
        ? Array.from({ length: 20 }, (_, i) => ({
            ...published,
            id: i + 10,
            slug: `note-${i + 1}`,
            title: `Engineering note ${i + 1}`,
          }))
        : [published, legacy];
    if (mode === "empty") posts = [];
    if (mode === "unpublished") posts = [legacy];
    const metadata = {
      number: page,
      size,
      totalElements: posts.length,
      totalPages: Math.ceil(posts.length / size),
    };
    const content = posts.slice(page * size, (page + 1) * size);
    // Exercise both supported Spring serializers, plus defensive draft rejection.
    if (mode === "draft-leak") content.push(draft);
    return json(
      mode === "many" ? { content, page: metadata } : { content, ...metadata },
    );
  }
  if (url.pathname === "/api/posts") {
    if (mode === "offline") return json({}, 503);
    if (mode === "empty") return json([draft]);
    if (mode === "large")
      return json(
        Array.from({ length: 101 }, (_, index) => ({
          ...published,
          id: index + 100,
        })),
      );
    return json([
      draft,
      published,
      {
        ...published,
        id: 3,
        title: "Legacy plain text note",
        slug: "legacy-note",
        content: "Legacy <script>literal code</script>\nSecond line",
        createdAt: "2026-10-01T10:00:00Z",
      },
    ]);
  }
  if (url.pathname === "/api/posts/published-note")
    return json(
      mode === "unpublished" ? { ...published, status: "DRAFT" } : published,
    );
  if (url.pathname === "/api/posts/secret-draft") return json(draft);
  if (url.pathname === "/api/posts/legacy-note")
    return json({
      ...published,
      title: "Legacy plain text note",
      slug: "legacy-note",
      content: "Legacy <script>literal code</script>\nSecond line",
    });
  return json({}, 404);
});
server.listen(3109, "127.0.0.1", () =>
  console.log("Public API test fixture ready on 3109"),
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => server.close(() => process.exit(0)));
