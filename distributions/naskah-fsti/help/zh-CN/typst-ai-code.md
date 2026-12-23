## 为什么 AI 生成的 Typst 代码经常失败

Typst 更新很快，而 ChatGPT、Gemini、Claude 等 AI 工具大多学习的是旧版 Typst 示例。Naskah 在浏览器中运行 **Typst 0.15**，因此 AI 代码常遇到以下问题：

- 使用已删除的旧函数，例如 `locate(loc => ...)`、`style(s => ...)` 或 `pattern(...)`（现在分别为 `context` 和 `tiling`）；
- 使用不可用的字体，例如 Times New Roman 或 Arial；Typst 只会警告，并悄悄改用其他字体；
- Typst Universe 包的版本号是编造的，或使用旧版 API；
- 图片或参考文献路径与项目中的文件不一致。

## 可直接粘贴给 AI 的提示词

在向 AI 工具请求 Typst 代码**之前**粘贴以下文字，生成的代码即可直接在 Naskah 中使用：

```text
This Typst code will be compiled with Typst 0.15 in a browser. Follow these rules:
1. Use current Typst syntax. Do not use removed functions such as locate(loc => ...), style(s => ...), or pattern(...); use context and tiling.
2. Only these fonts are available: Liberation Serif (for Times New Roman), Liberation Sans (for Arial), Libertinus Serif, New Computer Modern, and DejaVu Sans Mono. Do not use other fonts.
3. Typst Universe packages are allowed with a full version that really exists, for example #import "@preview/cetz:0.4.2": *. If unsure, work without packages.
4. Refer to images and bibliographies with relative paths, for example #image("images/logo.png") and #bibliography("references.bib").
5. Write one complete main.typ file that compiles as is.
```

如果仍有错误，请将预览面板中的错误信息复制到同一 AI 对话中，并再次说明编译使用 Typst 0.15。

## 更快的方法：从模板开始

对于有正式格式的文档，请先从**模板库**创建项目，再让 AI 只编写**章节内容**，而不是文档格式。模板的封面、审批页和版式保持不变，AI 生成的文字放入对应章节即可。

## 字体替代

| 需要的字体 | 在 Typst 中使用 |
|---|---|
| Times New Roman | `"Liberation Serif"`（字宽相同） |
| Arial、Helvetica | `"Liberation Sans"`（字宽相同） |
| Computer Modern（LaTeX 风格） | `"New Computer Modern"` |
| Courier New、Consolas | `"DejaVu Sans Mono"` |

也可以自行上传其他字体：将自由许可的 `.ttf` 或 `.otf` 文件上传到项目中，然后使用其字体族名称。

## 常见错误

- **`unknown variable: locate`**、**`unknown variable: style`** 或 **`only element functions can be used as selectors`**：代码使用了旧语法，请改用 `context`，例如 `#context counter(page).display()`。
- **`unknown variable: pattern`**：将 `pattern` 改为 `tiling`。
- **警告 `unknown font family`**：字体不可用，请按上表替换。
- **`package not found`** 或包加载失败：包名或版本错误，请在 Typst Universe 上核对版本。
- **`file not found`**：图片或 `.bib` 文件尚未上传、位于其他文件夹，或大小写不一致。
