## AI 工具生成的代码为何常常失败

ChatGPT、Gemini、Claude 等 AI 工具通常为装有完整 TeX Live 和系统字体的电脑编写 LaTeX。Naskah 直接在浏览器中使用 XeLaTeX 或 pdfLaTeX 编译 LaTeX，因此以下内容不可用：

- 电脑上安装的字体，例如 Times New Roman、Arial 或 Calibri；
- 仅限 LuaLaTeX 的功能，例如 babel 选项 `bidi=basic`、`\directlua` 或 `luacode` 宏包；
- 需要运行外部程序（shell escape）的宏包，例如 `minted`。

因上述原因编译失败时，预览面板会显示提示以及可直接复制的替换代码。

## 可直接粘贴给 AI 的提示词

在向 AI 工具请求 LaTeX 代码**之前**粘贴以下文字，生成的代码即可直接在 Naskah 中使用：

```text
This LaTeX code will be compiled with XeLaTeX in a browser (TeX Live 2026, no system fonts, no shell escape). Follow these rules:
1. Do not load fonts by system name such as \setmainfont{Times New Roman}. Use TeX Live file names, for example:
   \setmainfont{texgyretermes}[Extension=.otf, UprightFont=*-regular, BoldFont=*-bold, ItalicFont=*-italic, BoldItalicFont=*-bolditalic]
2. Do not use LuaLaTeX-only features (\directlua, luacode, the babel option bidi=basic).
3. Do not use packages that need shell escape (minted, svg, gnuplottex); use listings for source code.
4. Refer to images with relative paths, for example \includegraphics{images/logo.png}.
5. For the bibliography use BibTeX (natbib or \bibliographystyle) or biblatex with backend=bibtex. Biber is not available.
```

如果仍有错误，请将预览面板中的错误信息复制到同一 AI 对话中，并再次说明编译使用浏览器中的 XeLaTeX。

## 常见字体替代

按**文件名**加载字体，使用以下写法，并根据表格更换基本名称：

```latex
\setmainfont{texgyretermes}[
  Extension      = .otf,
  UprightFont    = *-regular,
  BoldFont       = *-bold,
  ItalicFont     = *-italic,
  BoldItalicFont = *-bolditalic
]
```

| 所需字体 | TeX Live 替代字体 | 基本名称 | 扩展名与后缀 |
|---|---|---|---|
| Times New Roman | TeX Gyre Termes | `texgyretermes` | `.otf`、`*-regular` |
| Arial、Helvetica | TeX Gyre Heros | `texgyreheros` | `.otf`、`*-regular` |
| Palatino、Book Antiqua | TeX Gyre Pagella | `texgyrepagella` | `.otf`、`*-regular` |
| Courier New（`\setmonofont`） | TeX Gyre Cursor | `texgyrecursor` | `.otf`、`*-regular` |
| Calibri | Carlito（字宽相同） | `Carlito` | `.ttf`、`*-Regular` |
| Cambria | Caladea（字宽相同） | `Caladea` | `.ttf`、`*-Regular` |
| Noto Serif / Noto Sans | Noto | `NotoSerif` / `NotoSans` | `.ttf`、`*-Regular` |
| Garamond | EB Garamond | `EBGaramond` | `.otf`、`*-Regular` |

后缀首字母大写时（`*-Regular`），也应写成 `*-Bold`、`*-Italic` 和 `*-BoldItalic`。

表格中没有的字体可以自行上传。下载可自由使用的字体文件（例如来自 Google Fonts），将四种字形（常规、粗体、斜体、粗斜体）上传到项目的 `fonts` 文件夹，然后在 `\setmainfont` 选项开头加入 `Path = fonts/,`。请确保星号后的文件名与上传的文件一致。

## 其他常见错误

- **`File ... .sty` 或 `.cls` not found**：TeX Live 中没有该宏包或文档类。如果它来自期刊或机构模板，请将 `.sty`/`.cls` 文件上传到项目根目录。
- **`File ... .png not found`** 或 **`Unable to load picture`**：图片尚未上传、位于其他文件夹，或文件名大小写不同（`Logo.PNG` 与 `logo.png` 不同）。
- **`Undefined control sequence`**：未知命令。通常是未在导言区加载对应宏包，或命令拼写错误。

使用新的宏包或字体后，首次编译可能较慢，因为需要先下载 TeX Live 文件，之后会缓存在浏览器中。
