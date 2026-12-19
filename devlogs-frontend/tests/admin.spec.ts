import { test, expect, type Page } from "@playwright/test";

type Article = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};
type Member = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  enabled: boolean;
};

async function mockApi(page: Page, role = "SUPERADMIN") {
  const state = {
    authenticated: true,
    role,
    failStatus: 0,
    hold: null as Promise<void> | null,
    writes: [] as {
      path: string;
      method: string;
      body: Record<string, unknown>;
      csrf: string | undefined;
    }[],
    postPages: [] as number[],
    userPages: [] as number[],
    posts: Array.from({ length: 12 }, (_, index): Article => ({
      id: index + 1,
      title: `Article ${index + 1}`,
      slug: `article-${index + 1}`,
      excerpt: "Technical notes",
      content:
        index === 0
          ? "Legacy <script>alert(1)</script>\nSecond line"
          : "Existing content",
      status: index % 2 ? "PUBLISHED" : "DRAFT",
      createdAt: "2026-11-01T10:00:00Z",
      updatedAt: "2026-11-02T10:00:00Z",
    })),
    users: Array.from({ length: 12 }, (_, index): Member => ({
      id: index + 1,
      firstName: index === 0 ? "Ada" : `User${index + 1}`,
      lastName: "Lovelace",
      email: index === 0 ? "ada@example.test" : `user${index + 1}@example.test`,
      role: index === 0 ? role : index === 1 ? "ADMIN" : "VIEWER",
      enabled: true,
    })),
  };
  const csrf = "mock-csrf-token";
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();
    const reply = (json: unknown, status = 200) =>
      route.fulfill({
        status,
        json,
        headers: {
          "Access-Control-Allow-Origin":
            request.headers().origin ?? "http://localhost:3000",
          "Access-Control-Allow-Credentials": "true",
        },
      });
    if (path === "/api/auth/me")
      return reply(
        state.authenticated
          ? {
              id: 1,
              firstName: "Ada",
              lastName: "Lovelace",
              email: "ada@example.test",
              roles: [`ROLE_${state.role}`],
            }
          : {},
        state.authenticated ? 200 : 401,
      );
    if (path === "/api/auth/csrf")
      return reply({ token: csrf, headerName: "X-CSRF-TOKEN" });
    if (path === "/api/auth/logout") {
      expect(request.headers()["x-csrf-token"]).toBe(csrf);
      state.authenticated = false;
      return route.fulfill({ status: 204 });
    }
    if (method !== "GET" && method !== "OPTIONS") {
      const body = request.postData()
        ? (request.postDataJSON() as Record<string, unknown>)
        : {};
      state.writes.push({
        path,
        method,
        body,
        csrf: request.headers()["x-csrf-token"],
      });
      expect(request.headers()["x-csrf-token"]).toBe(csrf);
      if (state.hold) await state.hold;
      if (state.failStatus) return reply({}, state.failStatus);
      if (path === "/api/admin/users" && method === "POST") {
        const user = { ...body, id: 50, enabled: true } as Member;
        state.users.push(user);
        return reply(user, 201);
      }
      if (path.startsWith("/api/admin/users/")) {
        const user = state.users.find(
          (item) => item.id === Number(path.split("/").pop()),
        )!;
        Object.assign(user, body);
        return reply(user);
      }
      if (path === "/api/admin/posts" && method === "POST") {
        const post = {
          ...body,
          id: 50,
          status: "DRAFT",
          createdAt: "2026-11-16T10:00:00Z",
          updatedAt: "2026-11-16T10:00:00Z",
        } as Article;
        state.posts.push(post);
        return reply(post, 201);
      }
      if (path.startsWith("/api/admin/posts/")) {
        const id = Number(path.split("/").pop());
        if (method === "DELETE") {
          state.posts = state.posts.filter((item) => item.id !== id);
          return route.fulfill({ status: 204 });
        }
        const post = state.posts.find((item) => item.id === id)!;
        Object.assign(post, body);
        return reply(post);
      }
    }
    const byId = /^\/api\/admin\/posts\/(\d+)$/.exec(path);
    if (byId && method === "GET") {
      const post = state.posts.find((item) => item.id === Number(byId[1]));
      return reply(post ?? {}, post ? 200 : 404);
    }
    if (path === "/api/admin/posts" || path === "/api/admin/users") {
      const users = path.endsWith("users");
      const number = Number(url.searchParams.get("page") ?? 0);
      const size = Number(url.searchParams.get("size") ?? 10);
      (users ? state.userPages : state.postPages).push(number);
      const records = users ? state.users : state.posts;
      const metadata = {
        size,
        number,
        totalElements: records.length,
        totalPages: Math.ceil(records.length / size),
      };
      const content = records.slice(number * size, (number + 1) * size);
      return reply(
        users
          ? { content, page: metadata }
          : {
              content,
              ...metadata,
              first: number === 0,
              last: (number + 1) * size >= records.length,
            },
      );
    }
    if (path.startsWith("/api/posts/")) {
      const post = state.posts.find(
        (item) =>
          item.slug === decodeURIComponent(path.slice("/api/posts/".length)),
      );
      return reply(post ?? {}, post ? 200 : 404);
    }
    if (path === "/api/posts") return reply(state.posts);
    return reply({}, 404);
  });
  await page.route("**/login", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    expect(route.request().headers()["x-csrf-token"]).toBe(csrf);
    state.authenticated = true;
    return route.fulfill({
      status: 200,
      body: "",
      headers: {
        "Access-Control-Allow-Origin":
          route.request().headers().origin ?? "http://localhost:3000",
        "Access-Control-Allow-Credentials": "true",
      },
    });
  });
  return state;
}

test("protected route, existing login and logout use CSRF", async ({
  page,
}) => {
  const api = await mockApi(page);
  api.authenticated = false;
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByPlaceholder("Username").fill("ada@example.test");
  await page
    .getByPlaceholder("Password", { exact: true })
    .fill("example-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await page.getByRole("button", { name: /Ada Lovelace/ }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("users modal preserves table/page, blocks closing during save and edits without password", async ({
  page,
}) => {
  const api = await mockApi(page);
  await page.goto("/admin/users");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("Page 2 of 2", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "New user" }).click();
  const dialog = page.getByRole("dialog");
  await expect(page.locator("table")).toBeVisible();
  await expect(dialog.getByRole("combobox").locator("option")).toHaveCount(4);
  await dialog.getByLabel("First name").fill("Grace");
  await dialog.getByLabel("Last name").fill("Hopper");
  await dialog.getByLabel("Email", { exact: true }).fill("grace@example.test");
  await dialog
    .getByLabel("Password", { exact: true })
    .fill("secure-password-123");
  let release!: () => void;
  api.hold = new Promise<void>((resolve) => {
    release = resolve;
  });
  await dialog
    .getByRole("button", { name: "Create user", exact: true })
    .click();
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeDisabled();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  release();
  api.hold = null;
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText("Page 2 of 2", { exact: false })).toBeVisible();
  await page
    .getByRole("button", { name: "Edit user11@example.test", exact: true })
    .click();
  await expect(dialog.getByLabel("New password")).toHaveValue("");
  await dialog.getByLabel("First name").fill("Edited");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(dialog).toHaveCount(0);
  expect(api.writes.at(-1)?.body.password).toBeNull();
  await expect(page.getByText("Edited Lovelace")).toBeVisible();
  await page.getByRole("button", { name: "New user" }).click();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: "New user" })).toBeFocused();
});

test("user role restrictions and self-role lock", async ({ page }) => {
  const api = await mockApi(page, "ADMIN");
  await page.goto("/admin/users");
  await expect(
    page.getByRole("button", { name: "Edit ada@example.test" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Edit user2@example.test" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "New user" }).click();
  await expect(
    page.getByRole("dialog").getByRole("combobox").locator("option"),
  ).toHaveText(["VIEWER", "CONTENT MANAGER"]);
  await page.keyboard.press("Escape");
  api.role = "SUPERADMIN";
  api.users[0].role = "SUPERADMIN";
  await page.reload();
  await page.getByRole("button", { name: "Edit ada@example.test" }).click();
  await expect(page.getByRole("dialog").getByRole("combobox")).toBeDisabled();
  await expect(
    page.getByRole("dialog").getByLabel("Email", { exact: true }),
  ).toBeDisabled();
});

test("clear HTTP error messages retain unsaved form values", async ({
  page,
}) => {
  const api = await mockApi(page);
  await page.goto("/admin/users");
  await page.getByRole("button", { name: "Edit user3@example.test" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("First name").fill("Kept");
  for (const [status, message] of [
    [400, "check the form"],
    [401, "session has expired"],
    [403, "permission"],
    [404, "could not be found"],
    [409, "already in use"],
  ] as const) {
    api.failStatus = status;
    await dialog.getByRole("button", { name: "Save changes" }).click();
    await expect(dialog.getByRole("alert")).toContainText(message);
    await expect(dialog.getByLabel("First name")).toHaveValue("Kept");
  }
});

test("rich article creates, reloads, previews and preserves manually edited slug", async ({
  page,
}) => {
  const api = await mockApi(page);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/admin/posts/new?returnPage=1");
  await page.getByLabel("Title", { exact: true }).fill("React and Java");
  await expect(page.getByLabel("Slug", { exact: true })).toHaveValue(
    "react-and-java",
  );
  await page.getByLabel("Slug", { exact: true }).fill("my-custom-slug");
  await page.getByLabel("Title", { exact: true }).fill("Changed title");
  await expect(page.getByLabel("Slug", { exact: true })).toHaveValue(
    "my-custom-slug",
  );
  const editor = page.getByRole("textbox", { name: "Article content" });
  await editor.fill("Technical article with <script>alert(1)</script> as text");
  await editor.press("ControlOrMeta+a");
  await page
    .getByRole("button", { name: "Bold (Ctrl+B)", exact: true })
    .click();
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await expect(
    page.getByRole("article", { name: "Article preview" }),
  ).toContainText("<script>alert(1)</script>");
  await expect(page.locator("article strong")).toBeVisible();
  await expect(page.locator("article script")).toHaveCount(0);
  await page.getByRole("button", { name: "Save article", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/posts\?page=1$/);
  expect(api.writes.at(-1)?.body.content).toMatch(/^<!--devlogs:html:v1-->/);
  expect(api.writes.at(-1)?.body).not.toHaveProperty("status");
  expect(api.posts.at(-1)?.status).toBe("DRAFT");
  await page.getByRole("link", { name: "Edit Changed title" }).click();
  await expect(editor.locator("strong")).toContainText("Technical article");
  await expect(
    page.getByRole("button", { name: "Save article", exact: true }),
  ).toBeDisabled();
  await editor.press("ControlOrMeta+End");
  await editor.press("Enter");
  await page.getByRole("button", { name: "Code block", exact: true }).click();
  await editor.pressSequentially("const answer = 42;");
  await page
    .getByRole("combobox", { name: "Code language", exact: true })
    .selectOption("javascript");
  await expect(editor.locator("pre code")).toContainText("const answer = 42;");
  await expect(editor.locator(".hljs-keyword")).toBeVisible();
  await page.getByRole("button", { name: "Save article", exact: true }).click();
  await expect(page).toHaveURL(/page=1/);
  await page.getByRole("link", { name: "Edit Changed title" }).click();
  await expect(editor.locator("pre code")).toContainText("const answer = 42;");
  await page.screenshot({
    path: "test-results/editor-desktop.png",
    fullPage: true,
    animations: "disabled",
  });
  expect(errors).toEqual([]);
});

test("legacy text is preserved on metadata edits and dirty cancel warns", async ({
  page,
}) => {
  const api = await mockApi(page);
  const original = api.posts[0].content;
  await page.goto("/admin/posts/1/edit");
  const editor = page.getByRole("textbox", { name: "Article content" });
  await expect(editor).toContainText("Legacy <script>alert(1)</script>");
  await expect(editor.locator("script")).toHaveCount(0);
  await page.getByLabel("Title", { exact: true }).fill("Metadata only");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page).toHaveURL(/\/1\/edit/);
  await page.getByRole("button", { name: "Save article", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/posts\?page=0/);
  expect(api.writes.at(-1)?.body.content).toBe(original);
});

test("post pagination and delete confirmation preserve current page", async ({
  page,
}) => {
  const api = await mockApi(page);
  await page.goto("/admin/posts");
  await expect(page.getByText("Article 1", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("Article 11", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Delete Article 11", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Cancel", exact: true })
    .click();
  expect(api.writes).toHaveLength(0);
  await page
    .getByRole("button", { name: "Delete Article 11", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete article", exact: true })
    .click();
  await expect(page.getByText("Article 11", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Article 12", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/page=1/);
  await page
    .getByRole("button", { name: "Delete Article 12", exact: true })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete article", exact: true })
    .click();
  await expect(page).toHaveURL(/page=0/);
  await expect(page.getByText("Article 1", { exact: true })).toBeVisible();
});

test("content manager can create but cannot edit/delete; viewer is read-only", async ({
  page,
}) => {
  const api = await mockApi(page, "CONTENT_MANAGER");
  await page.goto("/admin/posts");
  await expect(page.getByRole("link", { name: "Create post" })).toBeVisible();
  await expect(page.getByRole("link", { name: /^Edit Article/ })).toHaveCount(
    0,
  );
  await expect(
    page.getByRole("button", { name: /^Delete Article/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Users", exact: true }),
  ).toHaveCount(0);
  api.role = "VIEWER";
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Posts", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Create post" })).toHaveCount(0);
  await page.goto("/admin/posts/new");
  await expect(
    page.getByRole("alert").filter({ hasText: "permission" }),
  ).toContainText("permission");
});

test("mobile navigation, modal focus and overview use bounded real data", async ({
  page,
}) => {
  const api = await mockApi(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin");
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(page.getByText("Total posts", { exact: true })).toBeVisible();
  expect(api.postPages.length).toBeLessThanOrEqual(2);
  await page.screenshot({
    path: "test-results/overview-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Users", exact: true })
    .click();
  await page.getByRole("button", { name: "New user" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Shift+Tab");
  expect(
    await dialog.evaluate((element) =>
      element.contains(document.activeElement),
    ),
  ).toBe(true);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/users-mobile.png",
    fullPage: true,
    animations: "disabled",
  });
});

test("discarded and saved create forms start fresh on later visits; history warns", async ({
  page,
}) => {
  await mockApi(page);
  await page.goto("/admin/posts");
  await page.getByRole("link", { name: "Create post" }).click();
  await page.getByLabel("Title", { exact: true }).fill("Unfinished draft");
  await page
    .getByRole("textbox", { name: "Article content" })
    .fill("Unsaved body");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("link", { name: "Posts", exact: true }).first().click();
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue(
    "Unfinished draft",
  );
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.evaluate(() => history.back());
  await expect(page).toHaveURL(/posts\/new/);
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page).toHaveURL(/posts\?page=0/);
  await page.getByRole("link", { name: "Create post" }).click();
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue("");
  await page.getByLabel("Title", { exact: true }).fill("Saved draft");
  await page
    .getByRole("textbox", { name: "Article content" })
    .fill("Saved body");
  await page.getByRole("button", { name: "Save article", exact: true }).click();
  await expect(page).toHaveURL(/posts\?page=0/);
  await page.getByRole("link", { name: "Create post" }).click();
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue("");
});

test("large overview labels scoped counts and edit URLs load articles by ID", async ({
  page,
}) => {
  const api = await mockApi(page);
  api.posts.push(
    ...Array.from({ length: 30 }, (_, index) => ({
      ...api.posts[0],
      id: index + 100,
      slug: `extra-${index}`,
      title: `Extra ${index}`,
    })),
  );
  await page.goto("/admin");
  await expect(
    page.getByText("Published in loaded records", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("42", { exact: true })).toBeVisible();
  expect(api.postPages.length).toBeLessThanOrEqual(2);
  expect(api.postPages.every((page) => page === 0)).toBe(true);
  const title = page.getByLabel("Title", { exact: true });
  await page.goto("/admin/posts/1/edit");
  await expect(title).toHaveValue("Article 1");
  // The ID decides which article opens; a leftover slug is ignored.
  await page.goto("/admin/posts/2/edit?slug=article-1");
  await expect(title).toHaveValue("Article 2");
  await page.goto("/admin/posts/999/edit");
  await expect(
    page.getByRole("alert").filter({ hasText: "could not be found" }),
  ).toBeVisible();
  await page.goto("/admin/posts/abc/edit");
  await expect(
    page.getByRole("alert").filter({ hasText: "Invalid article ID" }),
  ).toBeVisible();
});

test("an image goes straight to storage and is saved with its media id", async ({
  page,
}) => {
  const api = await mockApi(page);
  const id = "bb2daf1d-174b-4a6b-9835-75bcd9b4f0b4";
  const publicUrl = "https://media.example.test/images/a.png";
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64",
  );
  const cors = {
    "Access-Control-Allow-Origin": "http://localhost:3000",
    "Access-Control-Allow-Credentials": "true",
  };
  let stored: Record<string, string> | undefined;
  await page.route("https://storage.example.test/**", async (route) => {
    if (route.request().method() === "PUT")
      stored = await route.request().allHeaders();
    await route.fulfill({
      status: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "PUT",
        "Access-Control-Allow-Headers": "content-type",
      },
    });
  });
  await page.route("**/api/admin/media/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/content"))
      return route.fulfill({ body: png, contentType: "image/png" });
    if (route.request().method() !== "POST") return route.fallback();
    return route.fulfill({
      headers: cors,
      json: path.endsWith("/presign")
        ? {
            id,
            uploadUrl: "https://storage.example.test/a.png?signature=x",
            headers: { "Content-Type": "image/png" },
          }
        : { id, url: publicUrl, width: 1, height: 1 },
    });
  });

  await page.goto("/admin/posts/new");
  await page.getByLabel("Title").fill("With a picture");
  await page.getByRole("button", { name: "Insert image" }).click();
  await page.getByRole("button", { name: "Insert new image" }).click();
  await page
    .getByLabel("Image file")
    .setInputFiles({ name: "a.png", mimeType: "image/png", buffer: png });
  await page.getByLabel("Alternative text").fill("A dot");
  await page.getByRole("button", { name: "Upload and insert" }).click();

  const image = page
    .getByRole("textbox", { name: "Article content" })
    .getByRole("img", { name: "A dot" });
  await expect(image).toHaveAttribute("src", new RegExp(`/${id}/content$`));
  expect(stored?.["content-type"]).toBe("image/png");
  expect(stored?.cookie).toBeUndefined();
  expect(stored?.["x-csrf-token"]).toBeUndefined();

  await page.getByRole("button", { name: "Save article" }).click();
  await expect.poll(() => api.writes.length).toBe(1);
  const content = String(api.writes[0].body.content);
  expect(content).toContain(`src="${publicUrl}"`);
  expect(content).toContain(`data-media-id="${id}"`);
});

test("published media is paginated in the library and reusable in the editor", async ({
  page,
}) => {
  const api = await mockApi(page);
  const items = Array.from({ length: 13 }, (_, index) => ({
    id: `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`,
    url: `https://media.example.test/images/${index}.png`,
    originalFilename: `photo-${index}.png`,
    contentType: "image/png",
    fileSize: 2048,
    width: 1,
    height: 1,
  }));
  await page.route(/\/api\/admin\/media(\?|\/|$)/, async (route) => {
    const url = new URL(route.request().url());
    // The editor's own preview of an inserted image.
    if (url.pathname.endsWith("/content")) return route.fulfill({ body: "" });
    const number = Number(url.searchParams.get("page") ?? 0);
    return route.fulfill({
      headers: {
        "Access-Control-Allow-Origin": "http://localhost:3000",
        "Access-Control-Allow-Credentials": "true",
      },
      json: {
        content: items.slice(number * 12, (number + 1) * 12),
        page: { size: 12, number, totalElements: 13, totalPages: 2 },
      },
    });
  });
  await page.route("https://media.example.test/**", (route) =>
    route.fulfill({ body: "" }),
  );

  await page.goto("/admin");
  await page.getByRole("link", { name: "Media", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/media$/);
  await page.getByRole("button", { name: "photo-0.png" }).click();
  await expect(
    page.getByRole("dialog").getByRole("link", { name: items[0].url }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("button", { name: "photo-12.png" })).toBeVisible();

  await page.goto("/admin/posts/new");
  await page.getByLabel("Title").fill("Reused picture");
  await page.getByRole("button", { name: "Insert image" }).click();
  await page.getByRole("button", { name: "photo-1.png" }).click();
  await page.getByLabel("Alternative text").fill("Reused");
  await page.getByRole("button", { name: "Insert selected" }).click();
  // Inserting while an image is selected must add to it, not replace it.
  const editor = page.getByRole("textbox", { name: "Article content" });
  await editor.locator("img").click({ force: true });
  await page.getByRole("button", { name: "Insert image" }).click();
  await page.getByRole("button", { name: "photo-2.png" }).click();
  await page.getByRole("button", { name: "Insert selected" }).click();
  await expect(editor.locator("img[src*='/content']")).toHaveCount(2);
  await page.getByRole("button", { name: "Save article" }).click();
  await expect.poll(() => api.writes.length).toBe(1);
  const content = String(api.writes[0].body.content);
  expect(content).toContain(`src="${items[2].url}"`);
  expect(content).toContain(`src="${items[1].url}"`);
  expect(content).toContain(`data-media-id="${items[1].id}"`);
});

test("a video is uploaded as it is and saved with its media id", async ({
  page,
}) => {
  const api = await mockApi(page);
  const id = "00000000-0000-4000-8000-000000000099";
  const url = `https://media.example.test/videos/${id}.mp4`;
  const bytes = Buffer.from("not decoded by the mocked storage");
  const declared: unknown[] = [];
  const stored: Buffer[] = [];
  const cors = {
    "Access-Control-Allow-Origin": "http://localhost:3000",
    "Access-Control-Allow-Credentials": "true",
  };
  await page.route(/\/api\/admin\/media(\?|\/|$)/, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() === "OPTIONS") return route.fallback();
    if (path.endsWith("/content")) return route.fulfill({ body: "" });
    if (path.endsWith("/presign")) {
      declared.push(request.postDataJSON());
      return route.fulfill({
        headers: cors,
        status: 201,
        json: {
          id,
          uploadUrl: "https://storage.example.test/upload",
          headers: { "Content-Type": "video/mp4" },
        },
      });
    }
    if (path.endsWith("/confirm"))
      return route.fulfill({
        headers: cors,
        json: { id, url, width: 320, height: 180 },
      });
    return route.fulfill({
      headers: cors,
      json: {
        content: [],
        page: { size: 12, number: 0, totalElements: 0, totalPages: 0 },
      },
    });
  });
  await page.route("https://storage.example.test/**", (route) => {
    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "PUT",
      "Access-Control-Allow-Headers": "content-type",
    };
    if (route.request().method() === "PUT")
      stored.push(route.request().postDataBuffer()!);
    return route.fulfill({ headers });
  });

  await page.goto("/admin/posts/new");
  await page.getByLabel("Title").fill("Moving picture");
  await page.getByRole("button", { name: "Insert video" }).click();
  await page.getByRole("button", { name: "Insert new video" }).click();
  await page
    .getByLabel("Video file")
    .setInputFiles({ name: "clip.mp4", mimeType: "video/mp4", buffer: bytes });
  await page.getByLabel("Description").fill("A clip");
  await page.getByRole("button", { name: "Upload and insert" }).click();
  await expect(
    page.getByRole("textbox", { name: "Article content" }).locator("video"),
  ).toHaveCount(1);
  // The editor keeps the browser's controls; the preview has its own player.
  await expect(page.locator(".ProseMirror video")).toHaveAttribute("controls");
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  const preview = page.getByRole("article", { name: "Article preview" });
  await expect(preview.locator("video")).not.toHaveAttribute("controls");
  await expect(
    preview.getByRole("button", { name: "Play video: A clip" }),
  ).toHaveCSS("opacity", "0.75");
  await page.getByRole("button", { name: "Save article" }).click();
  await expect.poll(() => api.writes.length).toBe(1);
  const content = String(api.writes[0].body.content);
  expect(content).toContain(`src="${url}"`);
  expect(content).toContain(`data-media-id="${id}"`);
  expect(declared).toEqual([
    { filename: "clip.mp4", contentType: "video/mp4", fileSize: bytes.length },
  ]);
  expect(stored.map(String)).toEqual([String(bytes)]);
});

