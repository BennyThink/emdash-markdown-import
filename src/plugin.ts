import type { BlockResponse } from "@emdash-cms/blocks";
import { pluginRoute, type PluginContext, type SandboxedPlugin } from "emdash/plugin";

import { convertMarkdown, markdownExtension, maxFileSize } from "./markdown.ts";

type Input = { collection: string; field: string; source: string; title?: string; filename: string };

async function destinations(ctx: PluginContext) {
  const collections = await ctx.schema?.listCollections() ?? [];
  return collections.filter((collection) => !collection.hidden).flatMap((collection) =>
    collection.fields
      .filter((field) => field.type === "portableText")
      .map((field) => ({
        collection: collection.slug,
        field: field.slug,
        label: `${collection.label} / ${field.label}`,
        titleField: [collection.titleField, "title", "name"]
          .find((slug) => collection.fields.some((field) =>
            field.slug === slug && (field.type === "string" || field.type === "text"),
          )),
      })),
  );
}

type Destination = Awaited<ReturnType<typeof destinations>>[number];
type ImportResult =
  | { ok: true; id: string; collection: string; imageCount: number }
  | { ok: false; error: string };

async function createDraft(
  input: Input,
  options: Destination[],
  ctx: PluginContext,
): Promise<ImportResult> {
  const destination = options.find(({ collection, field }) =>
    collection === input.collection && field === input.field,
  );
  if (!destination) return { ok: false, error: "请选择有效的内容集合和富文本字段。" };
  if (new TextEncoder().encode(input.source).length > maxFileSize) {
    return { ok: false, error: "Markdown 正文不能超过 1 MiB。" };
  }

  try {
    const draft = convertMarkdown(input.source, input.filename);
    if (!draft.blocks.length) return { ok: false, error: "Markdown 正文为空。" };
    const data: Record<string, unknown> = { [destination.field]: draft.blocks };
    if (destination.titleField) data[destination.titleField] = input.title?.trim() || draft.title;
    const item = await ctx.content?.create?.(destination.collection, data);
    if (!item) return { ok: false, error: "插件缺少创建草稿所需的权限。" };
    return { ok: true, id: item.id, collection: destination.collection, imageCount: draft.imageCount };
  } catch (error) {
    ctx.log.warn("Markdown draft import failed", { error: error instanceof Error ? error.name : "UnknownError" });
    return { ok: false, error: "无法创建草稿。请检查目标集合的必填字段及 Markdown 内容。" };
  }
}

function renderForm(options: Destination[]): BlockResponse {
  const blocks: BlockResponse["blocks"] = [
    { type: "header", text: "Markdown 导入" },
    { type: "section", text: "粘贴 Markdown 并创建草稿。图片会在原位置保留为文字占位。" },
  ];
  if (!options.length) {
    blocks.push({ type: "section", text: "站点暂无包含富文本字段的可用内容集合。" });
    return { blocks };
  }

  blocks.push({
    type: "form",
    fields: [
      {
        type: "select", action_id: "destination", label: "目标集合 / 正文字段",
        options: options.map(({ collection, field, label }) => ({ value: `${collection}/${field}`, label })),
        initial_value: `${options[0].collection}/${options[0].field}`,
      },
      { type: "text_input", action_id: "title", label: "草稿标题", placeholder: "留空时从正文提取标题" },
      { type: "text_input", action_id: "markdown", label: "Markdown 正文", multiline: true },
    ],
    submit: { action_id: "import", label: "导入为草稿" },
  });
  return { blocks };
}

const plugin = {
  routes: {
    admin: {
      methods: ["POST"],
      permission: "content:edit_any",
      async handler({ input }, ctx): Promise<BlockResponse> {
        const options = await destinations(ctx);
        const form = renderForm(options);
        if (!input || typeof input !== "object" || !("type" in input) || input.type !== "form_submit" ||
          !("action_id" in input) || input.action_id !== "import" ||
          !("values" in input) || !input.values || typeof input.values !== "object") {
          return form;
        }
        const { destination, markdown, title } = input.values as Record<string, unknown>;
        const [collection, field] = typeof destination === "string" ? destination.split("/") : [];
        const result = await createDraft({
          collection: collection ?? "", field: field ?? "", filename: "",
          source: typeof markdown === "string" ? markdown : "",
          title: typeof title === "string" ? title : undefined,
        }, options, ctx);
        if (!result.ok) return { ...form, toast: { type: "error", message: result.error } };
        return {
          blocks: [
            { type: "header", text: "Markdown 导入" },
            {
              type: "section",
              text: `草稿已创建，保留了 ${result.imageCount} 处图片占位。`,
              accessory: {
                type: "link", label: "打开草稿",
                target: { kind: "content", collection: result.collection, id: result.id },
              },
            },
            {
              type: "actions",
              elements: [{ type: "button", action_id: "reset", label: "继续导入" }],
            },
          ],
        };
      },
    },
    upload: pluginRoute({
      methods: ["POST"],
      permission: "content:edit_any",
      request: { body: "form-data", maxBytes: maxFileSize + 16 * 1024 },
      async handler({ input }, ctx): Promise<ImportResult> {
        const files = input.entries.filter((entry) => entry.name === "file");
        const file = files[0];
        if (files.length !== 1 || file.kind !== "file" || !markdownExtension.test(file.filename) ||
          file.bytes.byteLength > maxFileSize) {
          return { ok: false, error: "请选择一个不超过 1 MiB 的 .md 或 .markdown 文件。" };
        }

        let source: string;
        try {
          source = new TextDecoder("utf-8", { fatal: true }).decode(file.bytes);
        } catch {
          return { ok: false, error: "Markdown 文件必须使用 UTF-8 编码。" };
        }

        function value(name: string) {
          const entry = input.entries.find((entry) => entry.name === name);
          return entry?.kind === "text" ? entry.value : "";
        }
        return createDraft({
          collection: value("collection"), field: value("field"), filename: file.filename,
          title: value("title"), source,
        }, await destinations(ctx), ctx);
      },
    }),
  },
} satisfies SandboxedPlugin;

export default plugin;
