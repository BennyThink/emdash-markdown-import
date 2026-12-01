import assert from "node:assert/strict";
import test from "node:test";

import { convertMarkdown } from "../src/markdown.ts";

test("imports editable Portable Text and uses a frontmatter title", () => {
  const markdown = [
    "---", "title: 从本地导入", "---", "", "# 正文标题", "",
    "**粗体** *斜体* ~~删除~~ [链接](https://example.org) `code`", "",
    "1. Parent", "   - Child", "", "> Quote", "",
    "```js", "foo();", "```", "", "| A | B |", "| --- | --- |", "| C | D |",
  ].join("\r\n");
  const { title, blocks, imageCount } = convertMarkdown(markdown, "document.md");
  assert.equal(title, "从本地导入");
  assert.equal(imageCount, 0);
  assert.deepEqual(blocks.map((block) => block.style ?? block._type), [
    "h1", "normal", "normal", "normal", "blockquote", "code", "table",
  ]);
  const marks = blocks[1].children.flatMap((span) => span.marks);
  for (const mark of ["strong", "em", "strike-through", "code"]) assert(marks.includes(mark));
  assert.equal(blocks[1].markDefs[0].href, "https://example.org");
  assert.deepEqual(blocks.slice(2, 4).map(({ listItem, level }) => [listItem, level]), [
    ["number", 1], ["bullet", 2],
  ]);
  assert.equal(blocks[5].code, "foo();");
  assert.equal(blocks[6].rows[1].cells[1].content[0].text, "D");
});

test("keeps image placeholders in marked text, nested lists, tables, and HTML", () => {
  const markdown = [
    "# 文章", "", "前 **![封面](./cover.png)** 后", "", "- ![引用][photo]", "",
    "| 图片 |", "| --- |", "| ![远程](https://example.org/a?x=1&y=2) |", "",
    '<img alt="示意" src="diagram.png">', "", "[photo]: photos/a.png", "",
    "```md", "![示例](code.png)", "```",
  ].join("\n");
  const { title, blocks, imageCount } = convertMarkdown(markdown, "document.md");
  assert.equal(title, "文章");
  assert.equal(imageCount, 4);
  assert(!blocks.some((block) => block._type === "image"));
  assert.deepEqual(blocks[1].children.map((span) => span.text), ["前 ", "［图片占位：封面 — ./cover.png］", " 后"]);
  assert.equal(blocks[2].listItem, "bullet");
  assert.equal(blocks[2].children[0].text, "［图片占位：引用 — photos/a.png］");
  assert.equal(blocks[3].rows[1].cells[0].content[0].text, "［图片占位：远程 — https://example.org/a?x=1&y=2］");
  assert.equal(blocks[4].children[0].text, "［图片占位：示意 — diagram.png］");
  assert.equal(blocks[5].code, "![示例](code.png)");
});

test("leaves source comments out of the draft and uses the filename without a title", () => {
  const markdown = '<!--ec:block {"_type":"image","asset":{"url":"https://example.org"}} -->\n\n正文';
  const { title, blocks, imageCount } = convertMarkdown(markdown, "本地.MARKDOWN");
  assert.equal(title, "本地");
  assert.equal(imageCount, 0);
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].children[0].text, "正文");
  assert.equal(convertMarkdown(" \n\n", "empty.md").blocks.length, 0);
});

test("preserves prose between leading dividers that looks like frontmatter", () => {
  const { blocks } = convertMarkdown("---\n\n正文\n\n---\n\n后文", "sample.md");
  assert.deepEqual(blocks.map((block) => block.children?.[0].text ?? block._type), [
    "break", "正文", "break", "后文",
  ]);
});
