import type { PortableTextBlock } from "emdash/client";
import { JSON_SCHEMA, load } from "js-yaml";
import { Marked, type Token, type Tokens } from "marked";

export const maxFileSize = 1024 * 1024;
export const markdownExtension = /\.(?:md|markdown)$/i;

type Span = NonNullable<PortableTextBlock["children"]>[number];
const lexer = new Marked({ gfm: true, tokenizer: { url: () => undefined } });

export function convertMarkdown(source: string, filename: string) {
  let title = "";
  let imageCount = 0;
  let nextKey = 0;
  const key = () => `md${(nextKey++).toString(36)}`;

  const header = /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$)/m.exec(source);
  if (header?.index === 0) {
    try {
      const metadata = load(header[1], { schema: JSON_SCHEMA });
      if (metadata == null || (typeof metadata === "object" && !Array.isArray(metadata))) {
        if (metadata && "title" in metadata && typeof metadata.title === "string") {
          title = metadata.title.trim();
        }
        source = source.slice(header[0].length);
      }
    } catch {
      // If the header is ordinary prose or malformed YAML, keep it in the body.
    }
  }

  function image(alt: string, url: string): string {
    imageCount++;
    const path = /^data:/i.test(url) ? "内嵌图片" : url;
    const details = [alt.trim(), path.trim()].filter(Boolean).join(" — ");
    return details ? `［图片占位：${details}］` : "［图片占位］";
  }

  function html(source: string): string {
    const tags = /<!--[\s\S]*?(?:-->|$)|<\/?[a-z][\w:-]*(?=\s|\/?>)(?:"[^"]*"|'[^']*'|[^'"<>])*>/gi;
    const attributes = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
    return source.replace(tags, (tag) => {
      if (tag.startsWith("<!--")) return "";
      if (!/^<img(?=\s|\/?>)/i.test(tag)) return tag;
      const attrs = new Map<string, string>();
      for (const [, name, quoted, single, unquoted] of tag.slice(4, -1).matchAll(attributes)) {
        if (!attrs.has(name.toLowerCase())) attrs.set(name.toLowerCase(), quoted ?? single ?? unquoted ?? "");
      }
      const named: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
      const decode = (value = "") => value.replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (entity, code: string) => {
        if (!code.startsWith("#")) return named[code.toLowerCase()] ?? entity;
        const hex = code[1]?.toLowerCase() === "x";
        const point = Number.parseInt(code.slice(hex ? 2 : 1), hex ? 16 : 10);
        return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : entity;
      });
      return image(decode(attrs.get("alt")), decode(attrs.get("src") || attrs.get("srcset")));
    });
  }

  function inline(tokens: Token[]) {
    const spans: Span[] = [];
    const markDefs: NonNullable<PortableTextBlock["markDefs"]> = [];
    function visit(tokens: Token[], marks: string[]): void {
      function append(text: string, spanMarks = marks) {
        if (text) spans.push({ _type: "span", _key: key(), text, ...(spanMarks.length ? { marks: spanMarks } : {}) });
      }
      for (const token of tokens as Tokens.Generic[]) {
        switch (token.type) {
          case "strong":
          case "em":
          case "del":
            visit(token.tokens ?? [], [...marks, token.type === "del" ? "strike-through" : token.type]);
            break;
          case "link": {
            const href = token.href as string;
            const safe = !/[\u0000-\u0020\u007f\\]/.test(href) && !href.startsWith("//") &&
              (!/^[a-z][a-z0-9+.-]*:/i.test(href) || /^(https?:|mailto:|tel:)/i.test(href));
            if (!safe) {
              visit(token.tokens ?? [], marks);
              break;
            }
            const mark = key();
            markDefs.push({ _type: "link", _key: mark, href });
            visit(token.tokens ?? [], [...marks, mark]);
            break;
          }
          case "image":
            append(image(token.text ?? "", token.href ?? ""));
            break;
          case "html":
            append(html(token.block ? token.raw.trimEnd() : token.raw));
            break;
          case "codespan":
            append(token.text, [...marks, "code"]);
            break;
          case "br":
            append("\n");
            break;
          case "text":
            if (token.tokens) visit(token.tokens, marks);
            else append(token.text.replaceAll("\n", " "));
            break;
          default:
            append(token.text ?? token.raw);
        }
      }
    }
    visit(tokens, []);
    return { spans, markDefs };
  }

  function textBlock(tokens: Token[], style = "normal") {
    const { spans, markDefs } = inline(tokens);
    return { _type: "block", _key: key(), style, children: spans, markDefs };
  }

  function blocksFrom(tokens: Token[], level = 0): PortableTextBlock[] {
    const blocks: PortableTextBlock[] = [];
    for (const token of tokens as Tokens.Generic[]) {
      switch (token.type) {
        case "space":
        case "def":
        case "checkbox":
          break;
        case "heading":
        case "paragraph":
        case "text":
        case "html": {
          const style = token.type === "heading" ? `h${token.depth}` : "normal";
          const block = textBlock(token.tokens ?? [token], style);
          if (block.children.some((span) => span.text?.trim())) blocks.push(block);
          break;
        }
        case "blockquote":
          for (const block of blocksFrom(token.tokens ?? [], level)) {
            if (block._type === "block") block.style = "blockquote";
            blocks.push(block);
          }
          break;
        case "list":
          for (const item of token.items as Tokens.ListItem[]) {
            const listBlocks = blocksFrom(item.tokens, level + 1);
            const first = listBlocks[0];
            if (first?._type === "block" && !first.listItem) {
              first.listItem = token.ordered ? "number" : "bullet";
              first.level = level + 1;
              if (item.task) {
                first.children?.unshift({ _type: "span", _key: key(), text: item.checked ? "[x] " : "[ ] " });
              }
            }
            blocks.push(...listBlocks);
          }
          break;
        case "hr":
          blocks.push({ _type: "break", _key: key(), style: "lineBreak" });
          break;
        case "code":
          blocks.push({ _type: "code", _key: key(), language: token.lang || undefined, code: token.text });
          break;
        case "table": {
          const table = token as Tokens.Table;
          blocks.push({
            _type: "table",
            _key: key(),
            hasHeaderRow: true,
            rows: [table.header, ...table.rows].map((row, index) => ({
              _type: "tableRow",
              _key: key(),
              cells: row.map((cell, column) => {
                const { spans, markDefs } = inline(cell.tokens);
                return {
                  _type: "tableCell",
                  _key: key(),
                  content: spans,
                  markDefs,
                  isHeader: index === 0,
                  ...(table.align[column] ? { textAlign: table.align[column] } : {}),
                };
              }),
            })),
          });
          break;
        }
      }
    }
    return blocks;
  }

  const blocks = blocksFrom(lexer.lexer(source));
  const heading = blocks.find((block) => block.style === "h1")?.children
    ?.map((span) => span.text ?? "").join("").trim();
  return {
    title: title || heading || filename.replace(markdownExtension, "").trim() || "未命名草稿",
    blocks,
    imageCount,
  };
}
