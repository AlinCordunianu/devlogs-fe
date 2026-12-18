import { test, expect } from "@playwright/test";

const fixture = "http://127.0.0.1:3109";
test.beforeEach(async ({ request, page }) => {
  await request.post(`${fixture}/__state`, { data: { mode: "normal" } });
  await page.route("**/api/auth/me", (route) =>
    route.fulfill({ status: 401, json: {} }),
  );
  await page.route("**/test-image.svg", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="320"><rect width="640" height="320" fill="#25312e"/></svg>',
    }),
  );
});

test("homepage fetches on the server and never serializes drafts or article bodies", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Build. Break. Understand." }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Published engineering note", exact: true }),
  ).toBeVisible();
  const html = await (await request.get("/")).text();
  expect(html).not.toContain("DRAFT_TITLE_MUST_NEVER_RENDER");
  expect(html).not.toContain("DRAFT_BODY_MUST_NEVER_RENDER");
  expect(html).not.toContain("Real engineering ideas, in a test fixture.");
  const upstream = await (await request.get(`${fixture}/__requests`)).json();
  expect(
    upstream.some((item: { path: string }) => item.path === "/api/posts"),
  ).toBe(true);
  expect(
    upstream.every(
      (item: { cookie: null; authorization: null }) =>
        item.cookie === null && item.authorization === null,
    ),
  ).toBe(true);
  await expect(
    page.getByLabel("Generative Atlas: evolving generative systems"),
  ).toBeVisible();
});

test("ambient video autoplays, has a centered hover control, and preserves manual pauses", async ({
  page,
}) => {
  await page.goto("/");
  const video = page.locator("video");
  const button = page.getByRole("button", { name: "Pause video", exact: true });
  await expect
    .poll(() =>
      video.evaluate((v: HTMLVideoElement) => !v.paused && v.currentTime > 0),
    )
    .toBe(true);
  await page.mouse.move(0, 0);
  await expect(button).toHaveCSS("opacity", "0");
  await video.hover({ position: { x: 20, y: 20 } });
  await expect(button).toHaveCSS("opacity", "1");
  await page.mouse.move(0, 0);
  await expect(button).toHaveCSS("opacity", "0");
  await video.hover({ position: { x: 20, y: 20 } });
  const bounds = await video.boundingBox();
  const control = await button.boundingBox();
  expect(
    Math.abs(control!.x + control!.width / 2 - bounds!.x - bounds!.width / 2),
  ).toBeLessThan(1);
  expect(
    Math.abs(control!.y + control!.height / 2 - bounds!.y - bounds!.height / 2),
  ).toBeLessThan(1);
  await button.click();
  await page.mouse.move(0, 0);
  const play = page.getByRole("button", { name: "Play video", exact: true });
  await expect(play).toHaveCSS("opacity", "1");
  await video.hover({ position: { x: 20, y: 20 } });
  expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await video.scrollIntoViewIfNeeded();
  expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await play.focus();
  await play.press("Space");
  await expect(button).toBeVisible();
  await button.press("Enter");
  await expect(play).toBeVisible();
  expect(
    await video.evaluate((v: HTMLVideoElement) => ({
      muted: v.muted,
      loop: v.loop,
      inline: v.playsInline,
      controls: v.controls,
      preload: v.preload,
    })),
  ).toEqual({
    muted: true,
    loop: true,
    inline: true,
    controls: false,
    preload: "metadata",
  });
});

test("ambient video pauses offscreen and in background tabs, then resumes eligible playback", async ({
  page,
}) => {
  await page.goto("/");
  const video = page.locator("video");
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused))
    .toBe(true);
  const before = await video.boundingBox();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.paused))
    .toBe(true);
  await video.scrollIntoViewIfNeeded();
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused))
    .toBe(true);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.paused))
    .toBe(true);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      configurable: true,
      value: false,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused))
    .toBe(true);
  const after = await video.boundingBox();
  expect(after!.width).toBe(before!.width);
  expect(after!.height).toBe(before!.height);
  expect(after!.width / after!.height).toBeCloseTo(4, 1);
});

test("reduced motion uses a static poster and permits manual keyboard playback", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const video = page.locator("video");
  const play = page.getByRole("button", { name: "Play video", exact: true });
  await expect(play).toHaveCSS("opacity", "1");
  await expect(play).toHaveCSS("transition-duration", "0s");
  await expect(video).toHaveAttribute(
    "poster",
    "/media/devlogs-generative-atlas-poster.webp",
  );
  expect(
    await video.evaluate((v: HTMLVideoElement) => ({
      paused: v.paused,
      time: v.currentTime,
      autoplay: v.autoplay,
    })),
  ).toEqual({ paused: true, time: 0, autoplay: false });
  await play.focus();
  await play.press("Enter");
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => !v.paused))
    .toBe(true);
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.paused))
    .toBe(true);
  await video.scrollIntoViewIfNeeded();
  await expect(play).toBeVisible();
  expect(await video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
});

test("touch video controls stay visible and media failures keep Play accessible", async ({
  browser,
  page,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  const mobile = await context.newPage();
  await mobile.goto("/");
  const video = mobile.locator("video");
  const pause = mobile.getByRole("button", {
    name: "Pause video",
    exact: true,
  });
  await expect(pause).toHaveCSS("opacity", "1");
  const box = await video.boundingBox();
  expect(box!.width / box!.height).toBeCloseTo(16 / 9, 1);
  await expect(video).toHaveCSS("object-fit", "cover");
  await pause.tap();
  await expect(
    mobile.getByRole("button", { name: "Play video", exact: true }),
  ).toHaveCSS("opacity", "1");
  await mobile.screenshot({
    path: "test-results/atlas-mobile.png",
    fullPage: true,
  });
  await context.close();
  await page.route("**/media/*.mp4", (route) => route.abort());
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Play video", exact: true }),
  ).toHaveCSS("opacity", "1");
  await page.getByRole("button", { name: "Play video", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Play video", exact: true }),
  ).toBeVisible();
});

test("draft and missing detail pages do not reveal content or metadata", async ({
  page,
  request,
}) => {
  for (const slug of ["secret-draft", "not-a-post"]) {
    await page.goto(`/articles/${slug}`);
    await expect(
      page.getByRole("heading", { name: "Page not found." }),
    ).toBeVisible();
    const html = await (await request.get(`/articles/${slug}`)).text();
    expect(html).not.toContain("DRAFT_TITLE_MUST_NEVER_RENDER");
    expect(html).not.toContain("DRAFT_EXCERPT_MUST_NEVER_RENDER");
    expect(html).not.toContain("DRAFT_BODY_MUST_NEVER_RENDER");
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute(
      "content",
      /noindex/,
    );
  }
});

test("published article has TOC, highlighted copyable code, safe media and metadata", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/articles/published-note");
  await expect(
    page.getByRole("heading", {
      name: "Published engineering note",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.locator('h2[id="section-data-and-decisions"]'),
  ).toBeVisible();
  await expect(
    page.locator('h2[id="section-data-and-decisions-2"]'),
  ).toBeVisible();
  await expect(
    page.locator('.public-toc a[href="#section-data-and-decisions-2"]'),
  ).toBeVisible();
  await expect(page.locator(".public-code .hljs-keyword").first()).toHaveText(
    "const",
  );
  await page.getByRole("button", { name: "Copy code", exact: true }).click();
  await expect(page.locator('.public-code [role="status"]')).toHaveText(
    "Copied",
  );
  expect(
    (await page.evaluate(() => navigator.clipboard.readText())).replace(
      /\r\n/g,
      "\n",
    ),
  ).toBe("const answer = 42;\nconsole.log(answer);");
  expect(
    await page.evaluate(() => (window as Window & { __xss?: number }).__xss),
  ).toBeUndefined();
  expect(
    await page
      .locator(
        '.article-reading [onclick], .article-reading [onerror], .article-reading script, .article-reading [src^="javascript:"]',
      )
      .count(),
  ).toBe(0);
  await expect(page.getByAltText("Experiment diagram")).toHaveAttribute(
    "loading",
    "lazy",
  );
  await expect(page.locator("video")).toHaveAttribute("preload", "none");
  await expect(page.locator("video")).not.toHaveAttribute("autoplay");
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute(
    "content",
    "article",
  );
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    "Published engineering note | DevLogs",
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    "https://publication.example.test/devlogs-og.png",
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://publication.example.test/articles/published-note",
  );
  await page.screenshot({
    path: "test-results/public-article-desktop.png",
    fullPage: true,
    animations: "disabled",
  });
});

test("plain text is preserved and publication status is rechecked on a later request", async ({
  page,
  request,
}) => {
  await page.goto("/articles/legacy-note");
  await expect(page.locator(".legacy-article")).toContainText(
    "Legacy <script>literal code</script>",
  );
  await expect(page.locator(".article-reading script")).toHaveCount(0);
  await page.goto("/articles/published-note");
  await expect(
    page.getByRole("heading", {
      name: "Published engineering note",
      exact: true,
    }),
  ).toBeVisible();
  await request.post(`${fixture}/__state`, { data: { mode: "unpublished" } });
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Page not found." }),
  ).toBeVisible();
});

test("articles show published metadata and safe authors without search", async ({
  page,
  request,
}) => {
  await page.goto("/articles");
  await expect(page.locator(".publication-article-row")).toHaveCount(2);
  await expect(page.getByRole("searchbox")).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Search", exact: true }),
  ).toHaveCount(0);
  const first = page.locator(".publication-article-row").first();
  await expect(first).toContainText("Alin Cordunianu");
  await expect(first).toContainText("min read");
  await expect(first.locator("time")).toHaveAttribute(
    "datetime",
    "2026-11-12T10:00:00Z",
  );
  await expect(page.locator(".publication-article-row").last()).toContainText(
    "DevLogs",
  );
  await expect(
    page.locator(".publication-article-row").last().locator("time"),
  ).toHaveAttribute("datetime", "2026-11-10T10:00:00Z");
  await expect(
    page.locator('.publication-pagination [aria-disabled="true"]'),
  ).toHaveCount(2);
  const html = await (await request.get("/articles")).text();
  expect(html).not.toContain("PRIVATE_EMAIL_MUST_NEVER_RENDER");
  expect(html).not.toContain("DRAFT_TITLE_MUST_NEVER_RENDER");
  expect(html).not.toContain("Real engineering ideas, in a test fixture.");
  const upstream = await (await request.get(`${fixture}/__requests`)).json();
  expect(
    upstream.some(
      (item: { search: string }) => item.search === "?page=0&size=9",
    ),
  ).toBe(true);
  await page
    .getByRole("link", { name: "Published engineering note", exact: true })
    .click();
  await expect(page).toHaveURL(/\/articles\/published-note$/);
  await expect(
    page.getByRole("heading", {
      name: "Published engineering note",
      exact: true,
    }),
  ).toBeVisible();
});

test("article pagination survives reload and browser history and clamps invalid pages", async ({
  page,
  request,
}) => {
  await request.post(`${fixture}/__state`, { data: { mode: "many" } });
  await page.goto("/articles?page=1");
  await expect(page.locator(".publication-article-row")).toHaveCount(9);
  await expect(
    page.locator('.publication-pagination [aria-disabled="true"]'),
  ).toHaveText("Previous");
  await page.getByRole("link", { name: "Next", exact: true }).click();
  await expect(page).toHaveURL(/page=2$/);
  await expect(page.locator(".publication-pagination")).toContainText(
    "Page 2 of 3",
  );
  await page.reload();
  await expect(page.locator(".publication-article-row")).toHaveCount(9);
  await page.goBack();
  await expect(page.locator(".publication-pagination")).toContainText(
    "Page 1 of 3",
  );
  await page.goForward();
  await expect(page.locator(".publication-pagination")).toContainText(
    "Page 2 of 3",
  );
  await page.getByRole("link", { name: "Next", exact: true }).click();
  await expect(page.locator(".publication-article-row")).toHaveCount(2);
  await expect(
    page.locator('.publication-pagination [aria-disabled="true"]'),
  ).toHaveText("Next");
  await page.goto("/articles?page=999");
  await expect(page).toHaveURL(/page=3$/);
  for (const value of ["0", "-1", "nope", "1.5", "99999999999999999999"]) {
    await page.goto(`/articles?page=${value}`);
    await expect(page).toHaveURL(/page=1$/);
  }
});

test("articles reject drafts, reflect unpublishing, and handle empty and unavailable results", async ({
  page,
  request,
}) => {
  await request.post(`${fixture}/__state`, { data: { mode: "draft-leak" } });
  await page.goto("/articles");
  await expect(page.locator(".publication-article-row")).toHaveCount(2);
  expect(await page.content()).not.toContain("DRAFT_TITLE_MUST_NEVER_RENDER");
  await request.post(`${fixture}/__state`, { data: { mode: "unpublished" } });
  await page.reload();
  await expect(page.locator(".publication-article-row")).toHaveCount(1);
  await expect(
    page.getByRole("link", { name: "Published engineering note", exact: true }),
  ).toHaveCount(0);
  for (const mode of ["empty", "offline"]) {
    await request.post(`${fixture}/__state`, { data: { mode } });
    await page.goto("/articles");
    await expect(
      page.getByRole("heading", {
        name:
          mode === "empty"
            ? "The first entry is on its way."
            : "Articles will be back.",
      }),
    ).toBeVisible();
  }
});

test("articles remain readable without horizontal overflow at three widths", async ({
  page,
}) => {
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/articles");
    await expect(page.locator(".publication-article-row")).toHaveCount(2);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/public-articles-${width}.png`,
      fullPage: true,
    });
  }
});

test("homepage handles no published articles, upstream failures and oversized legacy indexes", async ({
  page,
  request,
}) => {
  for (const mode of ["empty", "offline", "large"]) {
    await request.post(`${fixture}/__state`, { data: { mode } });
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name:
          mode === "empty"
            ? "The first entry is on its way."
            : "The notebook will be back.",
      }),
    ).toBeVisible();
    await expect(page.getByText("DRAFT_TITLE_MUST_NEVER_RENDER")).toHaveCount(
      0,
    );
  }
});

test("public pages work at desktop, tablet and phone widths", async ({
  page,
}) => {
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(
      page.getByRole("link", {
        name: "Published engineering note",
        exact: true,
      }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/public-home-${width}.png`,
      fullPage: true,
      animations: "disabled",
    });
  }
  await page.goto("/about");
  await expect(
    page.getByRole("link", { name: "Visit my portfolio" }),
  ).toHaveAttribute("href", "https://www.alincordunianu.ro");
  await page.goto("/articles/published-note");
  await expect(page.locator(".public-toc-mobile")).toBeVisible();
  await page.locator(".public-toc-mobile summary").click();
  await expect(
    page.locator('.public-toc-mobile a[href="#section-next-experiment"]'),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
