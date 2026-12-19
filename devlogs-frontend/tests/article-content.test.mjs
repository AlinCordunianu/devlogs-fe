import { test } from "node:test";
import assert from "node:assert/strict";
import {
  editorDocument,
  encodeArticle,
  previewArticleHtml,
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

test("only uploaded images are kept, and the preview loads them through the API", () => {
  const id = "bb2daf1d-174b-4a6b-9835-75bcd9b4f0b4";
  const uploaded = `<img src="https://media.example.test/images/a.png" alt="A" width="3" height="2" data-media-id="${id}" />`;
  const html = sanitizeArticleHtml(
    `${uploaded}<img src="https://tracker.example.test/x.png"><img src="javascript:alert(1)" data-media-id="${id}" onerror="alert(1)">`,
  );
  assert.ok(html.startsWith(uploaded));
  assert.doesNotMatch(html, /tracker|javascript:|onerror/);
  assert.ok(previewArticleHtml(uploaded).includes(`src="/api/admin/media/${id}/content"`));
});

test("uploaded videos keep their player controls and need a media id", () => {
  const id = "bb2daf1d-174b-4a6b-9835-75bcd9b4f0b4";
  const uploaded = `<video src="https://media.example.test/videos/a.mp4" title="A" width="640" height="360" data-media-id="${id}" controls="" preload="metadata"></video>`;
  const html = sanitizeArticleHtml(
    `${uploaded}<video src="https://tracker.example.test/x.mp4" autoplay></video>`,
  );
  assert.doesNotMatch(html, /tracker|autoplay/);
  assert.match(html, /<video [^>]*controls/);
  const preview = previewArticleHtml(uploaded);
  assert.match(preview, /<video [^>]*controls/);
  assert.ok(preview.includes(`src="/api/admin/media/${id}/content"`));
});
