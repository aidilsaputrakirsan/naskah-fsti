// Copy for the home page's hero editor, template showcase, and FAQ.
// The previews are real Typst output: each SVG was compiled from the matching
// `code` below (plus a page setup preamble), so source and preview agree.
import citeEn from "@/assets/naskah/hero/cite-en.svg";
import citeId from "@/assets/naskah/hero/cite-id.svg";
import mathEn from "@/assets/naskah/hero/math-en.svg";
import mathId from "@/assets/naskah/hero/math-id.svg";
import tableEn from "@/assets/naskah/hero/table-en.svg";
import tableId from "@/assets/naskah/hero/table-id.svg";
import thumbModul from "@/assets/naskah/templates/modul-praktikum.png";
import thumbPenelitian from "@/assets/naskah/templates/penelitian-proposal.png";
import thumbPengabdian from "@/assets/naskah/templates/pengabdian-proposal.png";
import thumbTa from "@/assets/naskah/templates/ta-skripsi.png";
import type { ContentLocale } from "./content";

export type HeroTab = "math" | "table" | "cite";
export const HERO_TABS: readonly HeroTab[] = ["math", "table", "cite"];

export type HeroScene = {
  label: string;
  code: string;
  preview: string;
  previewAlt: string;
  cursor: string;
};

export type HeroCopy = {
  badge: string;
  badgeText: string;
  badgeTopic: string;
  demoLabel: string;
  project: string;
  saved: string;
  share: string;
  previewLabel: string;
  connected: string;
  compiled: string;
  scenes: Record<HeroTab, HeroScene>;
};

export const heroCopy: Record<ContentLocale, HeroCopy> = {
  id: {
    badge: "Baru",
    badgeText: "Template LPPM 2026 untuk penelitian dan pengabdian",
    badgeTopic: "research-templates",
    demoLabel: "Contoh penulisan",
    project: "Laporan Penelitian Hibah 2026",
    saved: "Tersimpan",
    share: "Bagikan",
    previewLabel: "Pratinjau",
    connected: "Terhubung",
    compiled: "Dikompilasi 0,3 dtk",
    scenes: {
      math: {
        label: "Rumus",
        cursor: "Ln 4, Kol 41",
        preview: mathId,
        previewAlt: "Pratinjau PDF: bagian 1. Metode dengan persamaan regresi linear berganda dan rumus MSE.",
        code: `= Metode
Curah hujan harian dimodelkan dengan
regresi linear berganda:
$ hat(y) = beta_0 + sum_i beta_i x_i $
dengan galat kuadrat rata-rata
$ "MSE" = 1/n sum_i (y_i - hat(y)_i)^2 $`
      },
      table: {
        label: "Tabel",
        cursor: "Ln 9, Kol 33",
        preview: tableId,
        previewAlt: "Pratinjau PDF: bagian 1. Hasil dengan Tabel 1, kinerja model per stasiun.",
        code: `= Hasil
Kinerja model pada dua stasiun
dirangkum dalam @tab:kinerja.
#figure(
  table(
    columns: 3,
    [*Stasiun*], [*RMSE (mm)*], [*$R^2$*],
    [Balikpapan], [4,21], [0,87],
    [Samarinda], [5,02], [0,81],
  ),
  caption: [Kinerja model per stasiun],
) <tab:kinerja>`
      },
      cite: {
        label: "Sitasi",
        cursor: "Ln 3, Kol 38",
        preview: citeId,
        previewAlt: "Pratinjau PDF: paragraf dengan dua sitasi gaya APA dan daftar pustaka otomatis.",
        code: `Hujan pesisir dipengaruhi monsun
@hidayat2024, sedangkan pola harian
mengikuti siklus konveksi @rahmah2019.

#bibliography(
  "pustaka.bib",
  style: "apa",
)`
      }
    }
  },
  en: {
    badge: "New",
    badgeText: "LPPM 2026 templates for research and community service",
    badgeTopic: "research-templates",
    demoLabel: "Writing examples",
    project: "Research Grant Report 2026",
    saved: "Saved",
    share: "Share",
    previewLabel: "Preview",
    connected: "Connected",
    compiled: "Compiled in 0.3 s",
    scenes: {
      math: {
        label: "Equations",
        cursor: "Ln 4, Col 41",
        preview: mathEn,
        previewAlt: "PDF preview: section 1. Method with a multiple linear regression equation and the MSE formula.",
        code: `= Method
Daily rainfall is modelled with
multiple linear regression:
$ hat(y) = beta_0 + sum_i beta_i x_i $
with the mean squared error
$ "MSE" = 1/n sum_i (y_i - hat(y)_i)^2 $`
      },
      table: {
        label: "Tables",
        cursor: "Ln 9, Col 33",
        preview: tableEn,
        previewAlt: "PDF preview: section 1. Results with Table 1, model performance by station.",
        code: `= Results
Model performance at both stations
is summarised in @tab:performance.
#figure(
  table(
    columns: 3,
    [*Station*], [*RMSE (mm)*], [*$R^2$*],
    [Balikpapan], [4.21], [0.87],
    [Samarinda], [5.02], [0.81],
  ),
  caption: [Model performance by station],
) <tab:performance>`
      },
      cite: {
        label: "Citations",
        cursor: "Ln 3, Col 38",
        preview: citeEn,
        previewAlt: "PDF preview: a paragraph with two APA citations and an automatic reference list.",
        code: `Coastal rain follows the monsoon
@hidayat2024, while the daily pattern
tracks the convection cycle @rahmah2019.

#bibliography(
  "pustaka.bib",
  style: "apa",
)`
      }
    }
  }
};

export type TemplateCard = { thumbnail: string; category: string; title: string; body: string; guide: string };

export type TemplatesCopy = {
  eyebrow: string;
  title: string;
  lead: string;
  more: string;
  cards: TemplateCard[];
};

export const templatesCopy: Record<ContentLocale, TemplatesCopy> = {
  id: {
    eyebrow: "Template siap pakai",
    title: "Jangan mulai dari halaman kosong",
    lead: "Sampul, format, dan lampiran sudah mengikuti panduan resmi ITK yang terbaru. Ganti contoh isinya dengan naskah Anda, sisanya sudah rapi.",
    more: "Masuk untuk melihat semua template",
    cards: [
      {
        thumbnail: thumbTa,
        category: "Tugas Akhir",
        title: "Skripsi, proyek, dan prototipe",
        body: "Format TA ITK 2025 dengan sampul resmi dan lembar pengesahan.",
        guide: "Panduan TA ITK 2025"
      },
      {
        thumbnail: thumbPenelitian,
        category: "Penelitian",
        title: "Proposal sampai laporan akhir",
        body: "Format LPPM 2026: rincian anggaran, SPTB, dan biodata tim.",
        guide: "LPPM 2026"
      },
      {
        thumbnail: thumbPengabdian,
        category: "Pengabdian Masyarakat",
        title: "PkM bersama mitra",
        body: "Batas tiap komponen anggaran diperiksa otomatis.",
        guide: "LPPM 2026"
      },
      {
        thumbnail: thumbModul,
        category: "Pembelajaran",
        title: "Modul praktikum",
        body: "Warna fakultas, tata tertib, dan halaman K3 siap pakai.",
        guide: "Rev.1"
      }
    ]
  },
  en: {
    eyebrow: "Ready-made templates",
    title: "Never start from a blank page",
    lead: "Covers, formatting, and appendices already follow the latest official ITK guidelines. Replace the sample content with yours; the rest is already in order.",
    more: "Sign in to see every template",
    cards: [
      {
        thumbnail: thumbTa,
        category: "Final project",
        title: "Thesis, project, and prototype",
        body: "ITK 2025 final-project format with the official cover and approval page.",
        guide: "ITK 2025 guide"
      },
      {
        thumbnail: thumbPenelitian,
        category: "Research",
        title: "From proposal to final report",
        body: "LPPM 2026 format: itemised budget, SPTB, and team biodata.",
        guide: "LPPM 2026"
      },
      {
        thumbnail: thumbPengabdian,
        category: "Community service",
        title: "Work with a partner community",
        body: "Every budget component is checked against its limit.",
        guide: "LPPM 2026"
      },
      {
        thumbnail: thumbModul,
        category: "Teaching",
        title: "Practicum module",
        body: "Faculty colours, lab rules, and a safety page ready to use.",
        guide: "Rev.1"
      }
    ]
  }
};

export type FaqCopy = { title: string; items: Array<{ q: string; a: string }> };

export const faqCopy: Record<ContentLocale, FaqCopy> = {
  id: {
    title: "Pertanyaan yang sering diajukan",
    items: [
      {
        q: "Apakah benar-benar gratis?",
        a: "Ya. Naskah FSTI berjalan di server FSTI ITK dan gratis untuk sivitas ITK. Tidak ada paket berbayar atau batas jumlah kolaborator."
      },
      {
        q: "Apakah mahasiswa bisa memakainya?",
        a: "Bisa. Mahasiswa masuk dengan akun Google ITK. Secara bawaan, mahasiswa membuka proyek yang dibagikan dosen, misalnya naskah tugas akhir bersama pembimbing."
      },
      {
        q: "Siapa yang bisa membaca dokumen saya?",
        a: "Hanya Anda dan orang yang Anda undang. Setiap proyek privat secara bawaan, dan admin fakultas hanya melihat data kuota, bukan isi dokumen."
      },
      {
        q: "Apakah saya harus menguasai LaTeX atau Typst dulu?",
        a: "Tidak. Mulai dari template resmi lalu isi teksnya. Palet simbol membantu menulis rumus, dan mode visual memungkinkan menulis tanpa melihat kode."
      }
    ]
  },
  en: {
    title: "Frequently asked questions",
    items: [
      {
        q: "Is it really free?",
        a: "Yes. Naskah FSTI runs on the FSTI ITK server and is free for the ITK community. There are no paid plans and no collaborator limit."
      },
      {
        q: "Can students use it?",
        a: "Yes. Students sign in with their ITK Google account. By default they open projects a lecturer shares with them, such as a final-project manuscript with their supervisor."
      },
      {
        q: "Who can read my documents?",
        a: "Only you and the people you invite. Every project is private by default, and faculty admins see quota figures, never document content."
      },
      {
        q: "Do I need to know LaTeX or Typst first?",
        a: "No. Start from an official template and fill in the text. The symbol palette helps with equations, and visual mode lets you write without seeing code."
      }
    ]
  }
};

/** Token classes for the hero's small Typst highlighter. */
export type TypstToken = { kind: "plain" | "heading" | "func" | "math" | "string" | "ref" | "label" | "strong" | "arg"; text: string };

const TOKEN_PATTERN =
  /(?<func>#[A-Za-z][\w-]*)|(?<math>\$[^$]*\$)|(?<string>"[^"]*")|(?<ref>@[\w:-]+)|(?<label><[\w:-]+>)|(?<strong>\*[^*]+\*)|(?<arg>\b[a-z][\w-]*:(?=\s))/g;

/** Splits one line of Typst markup into coloured tokens (display only). */
export function highlightTypst(line: string): TypstToken[] {
  if (/^=+\s/.test(line)) return [{ kind: "heading", text: line }];
  const tokens: TypstToken[] = [];
  let last = 0;
  for (const match of line.matchAll(TOKEN_PATTERN)) {
    const index = match.index ?? 0;
    if (index > last) tokens.push({ kind: "plain", text: line.slice(last, index) });
    const kind = (Object.entries(match.groups ?? {}).find(([, value]) => value !== undefined)?.[0] ??
      "plain") as TypstToken["kind"];
    tokens.push({ kind, text: match[0] });
    last = index + match[0].length;
  }
  if (last < line.length) tokens.push({ kind: "plain", text: line.slice(last) });
  return tokens;
}
