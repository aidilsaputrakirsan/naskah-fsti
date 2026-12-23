## ITK 毕业设计模板

模板库提供三种符合 ITK 2025 毕业设计（Tugas Akhir，TA）报告模板的类型：**学位论文（Skripsi）**、**项目型（Proyek）** 和 **原型型（Prototipe）**。格式为 A4，左边距 4 cm，上、右、下边距 3 cm，正文 12 pt、1.5 倍行距，章标题 14 pt 加粗，引用采用 Harvard 格式。

打开**模板库**，选择**毕业设计**分类，然后用对应类型创建项目。新项目在您分享给导师之前保持私有。

## 填写信息

所有信息都在 `main.typ` 顶部：题目（印尼文和英文）、姓名、学号、专业、系、学院、学位、导师、答辩老师、日期和个人简介。封面、声明页、审批页或认证页、摘要页和书脊都会根据这些信息自动生成。

每章的默认内容是 ITK 官方 TA 模板中的写作指引，请替换为您自己的内容。以 `// Panduan` 开头的注释不会被打印。

## 开题或终稿阶段

在 `main.typ` 中设置 `tahap`：

- `"proposal"`：封面显示 PROPOSAL，并包含导师审批页。
- `"revisi-proposal"`：审批页由导师和两位答辩老师签字。
- `"laporan"`：封面显示 LAPORAN（报告），并包含答辩委员会认证页。

仅用于开题的章节（例如进度计划）包裹在 `#khusus-proposal[...]` 中，在终稿中会自动隐藏。

## 封面与打印

PDF 以采用 ITK 官方背景的封面和内封页开头。设置 `sampul-cetak: true` 时，PDF 末尾还会附上封底（个人简介和 4×6 照片）以及供印刷店使用的书脊。要显示照片，请将照片上传到项目，并在个人简介中填写 `foto: "pas-foto.jpg"`。

双面打印时请设置 `bolak-balik: true`：每个部分都从右页开始，4 cm 边距始终位于装订一侧。

## 图、表和公式

图、表和公式按章编号（Gambar 2.1、Tabel 3.2、(4.1)），并自动列入图目录和表目录。表标题位于表上方，图标题位于图下方。将图片上传到项目后，把 `kotak-gambar[...]` 替换为 `image("file-name.png", width: 80%)`，并通过标签引用，例如 `@gbr:alur`。

## 参考文献

在 `pustaka.bib` 中编写参考文献（例如从 Zotero 或 Mendeley 导出的 BibTeX），并用 `@key` 引用。`harvard-ta-itk.csl` 中的 Harvard 格式会输出 (Author, 2024) 形式的引用，三位及以上作者缩写为 (Author dkk., 2024)。参考文献按字母顺序排列，只包含被引用的文献。也可以在**设置 → Zotero** 中将项目与 Zotero 关联。

## 字体

正文使用 Liberation Serif，封面使用 Liberation Sans。它们与 Times New Roman 和 Arial 的字号和字宽一致，但采用自由许可证，因此版式与官方 Word 模板相同。
