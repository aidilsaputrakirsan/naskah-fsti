## ITK 实验课讲义

**实验课讲义（ITK）**模板遵循 ITK 实验课讲义模板（Rev.1）：A4 纸，左、上页边距 3 cm，右、下页边距 2.5 cm，12 pt 字号、1.5 倍行距，页面标题为 16 pt 粗体。

打开**模板库**，选择**教学**分类，然后用**实验课讲义（ITK）**创建项目。示例内容是一门使用示例数据的计算机网络实验课。

## 填写信息

信息位于 `main.typ` 顶部：课程代码和名称、学期、学年、编写教师、审阅教师、专业负责人、专业、系、学院以及批准日期。封面和审批页会根据这些信息自动填写。封面使用新版 ITK 标志。

`warna-fakultas` 设置封面左侧色条的颜色。请改为所在学院的主色，例如 `warna-fakultas: rgb("#0b2fc4")`。

## 内容顺序

PDF 按官方模板排列：封面、审批页、整页实验室安全（K3）海报、导言（Pendahuluan）、实验守则（Tata Tertib Praktikum），然后是各个模块。

- `= Pendahuluan` 和 `= Tata Tertib Praktikum` 会新起一页并显示页面标题。
- `#modul[实验名称]` 在新页开始一个模块，编号为 MODUL 1、MODUL 2 等。
- `== 标题` 用于添加小标题，例如实验目的、理论基础、器材与材料、实验步骤、作业和附录。

## 指导框

黄色的 `#panduan[...]` 框包含官方模板中的指导说明。写完后将 `panduan` 设为 `false`，即可一次性从 PDF 中移除所有指导框。

## 器材、材料、图片和公式

用 `#tabel-alat(...)` 列出器材，用 `#tabel-bahan(...)` 列出材料。每行格式为 `([名称和规格], [数量], [单位])`，序号自动生成。

图片、表格和公式按模块编号（Gambar 1.1、Tabel 2.1、(1.1)）。将图片上传到项目，然后把 `kotak-gambar[...]` 替换为 `image("文件名.png", width: 70%)`。

## 安全海报和参考文献

ITK 综合实验室（UPA Laboratorium Terpadu）的安全海报位于 `aset/poster-k3-lab-terpadu.jpg`。若发布了新版，请上传新文件，并在 `poster-k3` 中更改文件名。

参考文献来自 `pustaka.bib`，例如从 Zotero 或 Mendeley 导出的 BibTeX。该文件中的所有条目都会列在参考文献部分，也可以在模块中用 `@key` 引用。

## 其他选项

`daftar-isi: true` 会在安全海报之后添加目录，`nomor-halaman: true` 会添加页码。官方模板中没有这两项，因此默认关闭。
