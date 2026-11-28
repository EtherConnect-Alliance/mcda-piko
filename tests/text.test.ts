import assert from "node:assert/strict";
import { test } from "node:test";

import { detectImage } from "@/lib/image.ts";
import { excerpt, sanitizeSearchTerm, slugifyAscii, stripMarkdown } from "@/lib/text.ts";

test("stripMarkdown removes scaffolding but keeps text", () => {
  const input = "# 标题\n\n**加粗** 与 [链接](https://example.com) 和 `code`\n\n- 项目一";
  const output = stripMarkdown(input);
  assert.equal(output, "标题 加粗 与 链接 和 code 项目一");
});

test("excerpt truncates with an ellipsis", () => {
  const output = excerpt("a".repeat(300), 10);
  assert.equal(output, "aaaaaaaaaa…");
});

test("sanitizeSearchTerm removes PostgREST metacharacters and control chars", () => {
  assert.equal(sanitizeSearchTerm("  foo,bar(baz)%_qux\n "), "foo bar baz qux");
  assert.equal(sanitizeSearchTerm("a".repeat(200)).length, 64);
});

test("slugifyAscii normalizes latin text and strips accents", () => {
  assert.equal(slugifyAscii("Café Launch 2.0!"), "cafe-launch-2-0");
  assert.equal(slugifyAscii("Minecraft"), "");
});

test("detectImage recognises raster signatures and rejects svg", () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]);
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
  const webp = new Uint8Array([
    0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50,
  ]);
  const gif = new TextEncoder().encode("GIF89a");
  const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>');

  assert.equal(detectImage(png)?.kind, "png");
  assert.equal(detectImage(jpeg)?.mime, "image/jpeg");
  assert.equal(detectImage(webp)?.extension, "webp");
  assert.equal(detectImage(gif)?.mime, "image/gif");
  assert.equal(detectImage(svg), null);
  assert.equal(detectImage(new Uint8Array([1, 2, 3])), null);
});
