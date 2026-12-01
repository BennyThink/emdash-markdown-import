# EmDash Markdown Import

[简体中文](#简体中文)

A sandboxed EmDash plugin that imports Markdown into editable drafts. It preserves headings, paragraphs, bold, italics, strikethrough, links, lists, quotes, code, horizontal rules, and tables. Images become editable text placeholders at their original positions, such as `［图片占位：Cover — ./images/cover.png］`. You can insert each image in the editor and remove its placeholder.

## Import from the admin panel

Run EmDash 1.6 or later with a sandbox runner configured. In the admin sidebar, open **Markdown 导入** (Markdown Import), choose the target collection and rich-text field, paste the Markdown source, and click **导入为草稿** (Import as Draft). If you leave the draft title blank, the plugin uses the YAML frontmatter `title`, the first level-one heading, or a default title. Headings stay in the body.

Editors and administrators can import drafts and assign authorship in the editor afterward. [Configure the plugin sandbox](https://docs.emdashcms.com/deployment/plugin-sandbox/)

## Upload a file with the API

Scripts and command-line clients can upload a local Markdown file directly. The endpoint accepts one UTF-8 `.md` or `.markdown` file up to 1 MiB. Set `collection` to the collection slug and `field` to its rich-text field slug. The optional `title` overrides the inferred title, which can fall back to the file name.

```bash
curl --fail-with-body --silent --show-error \
  -H "Authorization: Bearer ${EMDASH_API_TOKEN}" \
  -F "file=@./article.md" \
  -F "collection=posts" \
  -F "field=content" \
  "https://your-site.example/_emdash/api/plugins/markdown-import/upload"
```

The token needs the `admin` scope and permission to edit any content. Check `data.ok` in the response. On success, the response includes the draft ID and the number of image placeholders. [Plugin API documentation](https://docs.emdashcms.com/plugins/creating-plugins/api-routes/)

## Develop and publish

```bash
npm ci
npm run typecheck
npm test
npx emdash-plugin validate
npm run bundle
```

The manifest binds the release to `bennythink.bsky.social`. The maintainer can sign in locally and submit the plugin for registry review.

```bash
npx emdash-plugin login bennythink.bsky.social
npx emdash-plugin publish
```

The CLI prints the listing URL and a command to watch the review status. [Official publishing guide](https://docs.emdashcms.com/plugins/creating-plugins/publishing/)

## License

[MIT License](LICENSE).

## 简体中文

沙箱插件。将 Markdown 导入为 EmDash 的可编辑草稿，保留标题、段落、粗体、斜体、删除线、链接、列表、引用、代码、分隔线和表格。图片在原位置变成可编辑的文字占位，如 `［图片占位：封面 — ./images/cover.png］`。作者可在编辑器里插入图片并移除占位。

## 后台导入

站点需运行 EmDash 1.6 或以上版本并配置沙箱运行器。安装插件后，打开后台侧栏的 **Markdown 导入**，选择目标集合和正文字段，粘贴 Markdown，再点击 **导入为草稿**。草稿标题可手填，留空时使用 YAML frontmatter 的 `title`、正文中第一个一级标题或默认标题。正文中的标题保留。

导入面向编辑和管理员。EmDash 1.6 的沙箱内容创建接口无法为草稿指定作者，因此导入后可在编辑器里设置归属。 [沙箱运行器配置](https://docs.emdashcms.com/deployment/plugin-sandbox/)

## 文件上传 API

脚本或命令行可以通过 API 直接上传本地 Markdown 文件。接口接收一个 UTF-8 的 `.md` 或 `.markdown` 文件，最大 1 MiB。`collection` 和 `field` 分别是目标集合和富文本字段的 slug。`title` 可选，文件名可作为标题回退。

```bash
curl --fail-with-body --silent --show-error \
  -H "Authorization: Bearer ${EMDASH_API_TOKEN}" \
  -F "file=@./article.md" \
  -F "collection=posts" \
  -F "field=content" \
  "https://your-site.example/_emdash/api/plugins/markdown-import/upload"
```

令牌需要 `admin` scope 及编辑任意内容的权限。响应的 `data.ok` 表示是否导入成功，成功时会返回草稿 ID 和图片占位数量。 [插件 API 文档](https://docs.emdashcms.com/plugins/creating-plugins/api-routes/)

## 开发和发布

```bash
npm ci
npm run typecheck
npm test
npx emdash-plugin validate
npm run bundle
```

仓库的发布清单绑定 `bennythink.bsky.social`。维护者可在本机登录并提交官方目录审核。

```bash
npx emdash-plugin login bennythink.bsky.social
npx emdash-plugin publish
```

CLI 会输出目录链接和查看审核状态的命令。 [官方发布指南](https://docs.emdashcms.com/plugins/creating-plugins/publishing/)

## 许可证

[MIT 许可证](LICENSE)。

<details>
<summary>Third-party licenses</summary>

### Marked

Copyright (c) 2018+, MarkedJS (https://github.com/markedjs/)
Copyright (c) 2011-2018, Christopher Jeffrey (https://github.com/chjj/)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.

## Markdown

Copyright © 2004, John Gruber
http://daringfireball.net/
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

* Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
* Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.
* Neither the name “Markdown” nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

This software is provided by the copyright holders and contributors “as is” and any express or implied warranties, including, but not limited to, the implied warranties of merchantability and fitness for a particular purpose are disclaimed. In no event shall the copyright owner or contributors be liable for any direct, indirect, incidental, special, exemplary, or consequential damages (including, but not limited to, procurement of substitute goods or services; loss of use, data, or profits; or business interruption) however caused and on any theory of liability, whether in contract, strict liability, or tort (including negligence or otherwise) arising in any way out of the use of this software, even if advised of the possibility of such damage.

### js-yaml

```text
(The MIT License)

Copyright (C) 2011-2015 by Vitaly Puzrin

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

</details>
