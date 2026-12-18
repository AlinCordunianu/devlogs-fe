import { test } from "node:test";
import assert from "node:assert/strict";
import {
  editorDocument,
  encodeArticle,
  sanitizeArticleHtml,
  slugFromTitle,
} from "../src/lib/article-content.ts";

test("sanitizer removes executable markup and preserves supported code/link structure", () => {
  const html = sanitizeArticleHtml(
    '<h2 onclick="alert(1)">Title</h2><script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">bad</a><pre><code class="language-java evil">class Example {}</code></pre><a href="https://example.com" target="_blank">safe</a>',
  );
  assert.doesNotMatch(html, /<script|onclick|onerror|javascript:|<img|evil/);
  assert.ok(html.includes('class="language-java"'));
  assert.ok(html.includes('rel="noopener noreferrer"'));
  assert.ok(html.includes("<h2>Title</h2>"));
  assert.equal(editorDocument(encodeArticle(html)), html);
});

test("legacy markup-like plain text is passed as literal JSON text nodes", () => {
  const text = "<p>literal text</p>\nconst a = 1 < 2;";
  const result = editorDocument(text);
  assert.equal(typeof result, "object");
  assert.ok(JSON.stringify(result).includes("<p>literal text</p>"));
  assert.equal(slugFromTitle("React, Java & caf\u00e9!"), "react-java-cafe");
});
