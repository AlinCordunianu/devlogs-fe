import { test, expect } from "@playwright/test";

test.beforeEach(async ({ request, page }) => {
  await request.post("http://127.0.0.1:3109/__state", {
    data: { mode: "normal" },
  });
  await page.route("**/api/auth/me", (route) =>
    route.fulfill({ status: 401, json: {} }),
  );
});

test("hero reveals words in order without moving the settled layout", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const samples: { t: number; opacity: number[] }[] = [];
    (window as Window & { motionSamples?: typeof samples }).motionSamples =
      samples;
    const start = performance.now();
    const sample = () => {
      const words = [
        ...document.querySelectorAll<HTMLElement>("[data-hero-word]"),
      ];
      if (
        words.length === 3 &&
        words.every((word) => word.style.opacity !== "")
      ) {
        samples.push({
          t: performance.now(),
          opacity: words.map((word) => Number(word.style.opacity)),
        });
      }
      if (performance.now() - start < 15000) requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window as Window & { motionSamples?: unknown[] }).motionSamples
            ?.length ?? 0,
      ),
    )
    .toBeGreaterThan(3);
  await expect(page.locator("[data-hero-video]")).not.toHaveAttribute(
    "style",
    /opacity/,
  );
  await expect
    .poll(() =>
      page
        .locator("[data-hero-word]")
        .evaluateAll((words) =>
          words.every((word) => !word.getAttribute("style")),
        ),
    )
    .toBe(true);
  const samples = await page.evaluate(
    () =>
      (
        window as Window & {
          motionSamples?: { t: number; opacity: number[] }[];
        }
      ).motionSamples ?? [],
  );
  expect(
    samples.some(
      (sample) =>
        sample.opacity[0] > sample.opacity[1] &&
        sample.opacity[1] > sample.opacity[2],
    ),
  ).toBe(true);
  // Derive visual separation from an intermediate frame; the browser may miss
  // the very first frame while compiling the development route.
  const middle = samples.find(
    (sample) =>
      sample.opacity[2] > 0.05 &&
      sample.opacity[0] < 0.995 &&
      sample.opacity[0] > sample.opacity[1] &&
      sample.opacity[1] > sample.opacity[2],
  );
  expect(middle).toBeDefined();
  const elapsed = middle!.opacity.map(
    (opacity) => 0.6 * (1 - Math.cbrt(1 - opacity)),
  );
  expect(elapsed[0] - elapsed[1]).toBeCloseTo(0.12, 1);
  expect(elapsed[1] - elapsed[2]).toBeCloseTo(0.12, 1);
  const geometry = await page
    .locator(".publication-hero h1")
    .evaluate((heading) => {
      const words = [...heading.querySelectorAll("span")].map((word) =>
        word.getBoundingClientRect(),
      );
      return {
        sameFirstLine: Math.abs(words[0].y - words[1].y) < 1,
        secondLine: words[2].y > words[1].y,
      };
    });
  expect(geometry).toEqual({ sameFirstLine: true, secondLine: true });
  expect(errors).toEqual([]);
});

test("article rows stagger once and stay revealed after repeated scrolling", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.goto("/");
  const rows = page.locator(".home-page .publication-article-row");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toHaveCSS("opacity", "0");
  await page
    .locator(".publication-latest")
    .evaluate((section) => section.scrollIntoView({ block: "start" }));
  await page.waitForFunction(() => {
    const rows = [...document.querySelectorAll(".publication-article-row")];
    const opacity = rows.map((row) => Number(getComputedStyle(row).opacity));
    return (
      opacity.length > 1 &&
      opacity[0] > 0.05 &&
      opacity[0] < 1 &&
      opacity[0] > opacity[1]
    );
  });
  await expect(rows.last()).toHaveCSS("opacity", "1");
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.evaluate(() => scrollTo(0, 0));
  await expect(rows.first()).toHaveCSS("opacity", "1");
  await page.locator(".publication-latest").scrollIntoViewIfNeeded();
  await expect(rows.first()).toHaveCSS("transform", "none");
  await expect(rows.last()).toHaveCSS("opacity", "1");
});

test("reduced motion is immediately readable, including live preference changes", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const route of ["/", "/about"]) {
    await page.goto(route);
    await expect(page.locator("[data-motion]").first()).toBeAttached();
    expect(
      await page
        .locator(
          "[data-reveal], [data-hero-word], [data-hero-description], [data-hero-action], [data-hero-video], .home-page .publication-article-row",
        )
        .evaluateAll((elements) =>
          elements.every(
            (element) =>
              getComputedStyle(element).opacity === "1" &&
              getComputedStyle(element).transform === "none",
          ),
        ),
    ).toBe(true);
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".publication-topic-note h2")).toHaveCSS(
    "opacity",
    "1",
  );
  await expect(page.locator(".publication-topic-note h2")).toHaveCSS(
    "transform",
    "none",
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator(".publication-topic-note h2")).toHaveCSS(
    "opacity",
    "1",
  );
});

test("presentation HTML stays readable without JavaScript", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    javaScriptEnabled: false,
  });
  const page = await context.newPage();
  for (const route of ["/", "/about"]) {
    await page.goto(route);
    await expect(page.locator("main h1")).toBeVisible();
    for (const selector of ["[data-hero-word]", "[data-reveal]"]) {
      const elements = page.locator(selector);
      for (const element of await elements.all())
        await expect(element).toHaveCSS("opacity", "1");
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await context.close();
});

test("About reveals sections and hash-linked content without layout changes", async ({
  page,
}) => {
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/about#machine-learning");
    await expect(page.locator("#machine-learning")).toHaveCSS("opacity", "1");
    await expect(page.locator("#machine-learning")).toHaveCSS(
      "transform",
      "none",
    );
    await expect(page.locator(".publication-page-heading p")).toHaveCSS(
      "transform",
      "none",
    );
    for (const selector of [
      ".publication-about-intro",
      ".publication-about-topics",
      ".publication-about-close",
    ]) {
      await page.locator(selector).scrollIntoViewIfNeeded();
      await expect(page.locator(`${selector} [data-reveal]`).last()).toHaveCSS(
        "transform",
        "none",
      );
    }
    await page.evaluate(() => {
      (document.activeElement as HTMLElement)?.blur();
      scrollTo(0, 0);
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/motion-about-${width}.png`,
      fullPage: true,
    });
  }
});

test("listing motion cleans up before article detail and admin navigation", async ({
  page,
}) => {
  for (let visit = 0; visit < 2; visit++) {
    await page.goto("/");
    await page.getByRole("link", { name: "Explore articles" }).click();
    await expect(page).toHaveURL(/\/articles$/);
    await expect(
      page.locator(".articles-page:visible [data-motion]"),
    ).toHaveCount(3);
    // Next 16 caches inactive routes inside Activity boundaries. The hidden
    // DOM may remain; its GSAP effects must still revert when it is hidden.
    expect(
      await page
        .locator(".home-page [data-hero-word]")
        .evaluateAll((words) =>
          words.every((word) => !word.getAttribute("style")),
        ),
    ).toBe(true);
    await expect(
      page.locator(".articles-page:visible .publication-article-row").first(),
    ).toHaveCSS("transform", "none");
    await page
      .getByRole("link", { name: "About", exact: true })
      .first()
      .click();
    await expect(
      page.locator(".about-page:visible .publication-page-heading h1"),
    ).toHaveCSS("opacity", "1");
  }
  await page.goto("/articles/published-note");
  await expect(page.locator("[data-motion]")).toHaveCount(0);
  await page.goto("/admin");
  await expect(page.locator("[data-motion]")).toHaveCount(0);
});

test("article listing rows reveal once per result page and pagination remains functional", async ({
  page,
  request,
}) => {
  await request.post("http://127.0.0.1:3109/__state", {
    data: { mode: "many" },
  });
  await page.setViewportSize({ width: 390, height: 650 });
  await page.goto("/articles?page=1");
  const rows = page.locator(".articles-page:visible .publication-article-row");
  await expect(rows).toHaveCount(9);
  await page.waitForFunction(() => {
    const rows = [
      ...document.querySelectorAll(".articles-page .publication-article-row"),
    ];
    const opacity = rows.map((row) => Number(getComputedStyle(row).opacity));
    return (
      opacity.length === 9 &&
      opacity[0] > 0.05 &&
      opacity[0] < 1 &&
      opacity[0] > opacity[8]
    );
  });
  await expect(rows.last()).toHaveCSS("opacity", "1");
  const pagination = page.getByRole("navigation", {
    name: "Article pagination",
  });
  await pagination.scrollIntoViewIfNeeded();
  await expect(pagination.locator("[data-reveal]").last()).toHaveCSS(
    "transform",
    "none",
  );
  await page.evaluate(() => scrollTo(0, 0));
  await expect(rows.last()).toHaveCSS("transform", "none");
  await pagination.getByRole("link", { name: "Next", exact: true }).click();
  await expect(page).toHaveURL(/page=2$/);
  await expect(rows.first()).toContainText("Engineering note 10");
  await rows.first().scrollIntoViewIfNeeded();
  await expect(rows.last()).toHaveCSS("opacity", "1");
  await pagination.getByRole("link", { name: "Next", exact: true }).click();
  await expect(rows).toHaveCount(2);
  await expect(rows.last()).toHaveCSS("opacity", "1");
  await expect(pagination).toContainText("Page 3 of 3");
});

test("article listing honors reduced motion and detail pages remain unanimated", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/articles");
    await expect(
      page.locator(".articles-page .publication-article-row"),
    ).toHaveCount(2);
    expect(
      await page
        .locator(
          ".articles-page [data-reveal], .articles-page .publication-article-row",
        )
        .evaluateAll((elements) =>
          elements.every(
            (element) =>
              getComputedStyle(element).opacity === "1" &&
              getComputedStyle(element).transform === "none",
          ),
        ),
    ).toBe(true);
    await page.screenshot({
      path: `test-results/motion-articles-${width}.png`,
      fullPage: true,
    });
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page
    .getByRole("link", { name: "Published engineering note", exact: true })
    .click();
  await expect(page).toHaveURL(/\/articles\/published-note$/);
  await expect(
    page.locator("main:visible [data-motion], main:visible [data-reveal]"),
  ).toHaveCount(0);
  await expect(page.locator(".publication-article-header h1")).toHaveCSS(
    "transform",
    "none",
  );
});

test("presentation layouts stay stable at desktop, tablet and phone sizes", async ({
  page,
}) => {
  const shifts: string[] = [];
  await page.addInitScript(() => {
    (window as Window & { heroLayoutShifts?: number }).heroLayoutShifts = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & {
          value: number;
          hadRecentInput: boolean;
          sources?: { node?: Node }[];
        };
        if (
          !shift.hadRecentInput &&
          shift.sources?.some(
            (source) =>
              source.node instanceof Element &&
              !!source.node.closest(".publication-hero, [data-hero-video]"),
          )
        ) {
          const state = window as Window & { heroLayoutShifts?: number };
          state.heroLayoutShifts = (state.heroLayoutShifts ?? 0) + shift.value;
        }
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
  page.on("pageerror", (error) => shifts.push(error.message));
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.locator("[data-hero-video]")).not.toHaveAttribute(
      "style",
      /opacity/,
    );
    await expect
      .poll(() =>
        page
          .locator("[data-hero-word]")
          .evaluateAll((words) =>
            words.every((word) => !word.getAttribute("style")),
          ),
      )
      .toBe(true);
    await page.evaluate(() => document.fonts.ready);
    for (const section of [".publication-latest", ".publication-topic-note"]) {
      await page.locator(section).scrollIntoViewIfNeeded();
      await expect(page.locator(`${section} h2`)).toHaveCSS("opacity", "1");
    }
    await expect(
      page.locator(".publication-topic-note [data-reveal]").last(),
    ).toHaveCSS("transform", "none");
    await page.evaluate(() => scrollTo(0, 0));
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(
      await page.evaluate(
        () =>
          (window as Window & { heroLayoutShifts?: number }).heroLayoutShifts ??
          0,
      ),
    ).toBeLessThan(0.01);
    await page.screenshot({
      path: `test-results/motion-home-${width}.png`,
      fullPage: true,
    });
  }
  expect(shifts).toEqual([]);
});
