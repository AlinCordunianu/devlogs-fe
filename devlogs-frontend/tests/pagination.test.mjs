import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizePage, articlePageNumber } from "../src/lib/pagination.ts";
import { publishedPost, publicationDate, articleAuthor } from "../src/lib/public-post-data.ts";

test("Spring page serializers produce consistent metadata and boundary states", () => {
  const metadata = { number: 1, size: 9, totalPages: 2, totalElements: 10 };
  const direct = normalizePage({ content: [1], ...metadata });
  assert.deepEqual(direct, normalizePage({ content: [1], page: metadata }));
  assert.equal(direct.first, false);
  assert.equal(direct.last, true);
  assert.throws(() => normalizePage({ content: [], ...metadata, size: 0 }));
  assert.throws(() => normalizePage({ content: [], page: null }));
  for (const invalid of [undefined, ["2"], "-1", "0", "1.2", "NaN", "9999999999999999"]) {
    assert.equal(articlePageNumber(invalid), 1);
  }
  assert.equal(articlePageNumber("3"), 3);
});

test("public normalization rejects drafts and keeps publication dates and safe author names", () => {
  const source = { id: 1, title: "Note", slug: "note", content: "Text", status: "PUBLISHED",
    createdAt: "2026-01-01", updatedAt: "2026-01-02", publishedAt: "2026-01-03",
    author: { id: 1, firstName: " Alin ", lastName: "Cordunianu", email: "private@example.test" } };
  const post = publishedPost(source);
  assert.equal(publicationDate(post), source.publishedAt);
  assert.equal(articleAuthor(post), "Alin Cordunianu");
  assert.equal(JSON.stringify(post).includes("private@example.test"), false);
  assert.equal(publishedPost({ ...source, status: "DRAFT" }), null);
  const legacy = publishedPost({ ...source, publishedAt: null, author: null });
  assert.equal(publicationDate(legacy), source.createdAt);
  assert.equal(articleAuthor(legacy), "DevLogs");
});
