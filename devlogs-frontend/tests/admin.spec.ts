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
  await page.goto("/admin/posts/1/edit?slug=article-1");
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

test("large overview labels scoped counts and ID-only edit URLs do not guess endpoints", async ({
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
  await page.goto("/admin/posts/1/edit");
  await expect(
    page.getByRole("alert").filter({ hasText: "Open an article" }),
  ).toBeVisible();
  await page.goto("/admin/posts/2/edit?slug=article-1");
  await expect(
    page.getByRole("alert").filter({ hasText: "different article" }),
  ).toBeVisible();
});
