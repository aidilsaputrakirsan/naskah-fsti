// Copy for the Naskah FSTI public pages (home sections, comparison page and
// the sign-in showcase). It lives here instead of the shared i18n catalogs
// because it is long, Naskah-specific prose that upstream TOSS never needs.
// Indonesian and English are written out; other locales fall back to English.
import type { UiLocale } from "@/lib/i18n";

export type ContentLocale = "id" | "en";

export function contentLocale(locale: UiLocale): ContentLocale {
  return locale === "id" ? "id" : "en";
}

/** ✓ available, ◐ partial or limited, ✕ not available. */
export type Mark = "yes" | "partial" | "no";
export type Cell = { mark: Mark; note?: string };
export type ComparisonRow = {
  id: string;
  feature: string;
  overleafFree: Cell;
  overleafPremium: Cell;
  naskah: Cell;
};
export type ComparisonGroup = { title: string; rows: ComparisonRow[] };

const y = (note?: string): Cell => ({ mark: "yes", note });
const p = (note?: string): Cell => ({ mark: "partial", note });
const n = (note?: string): Cell => ({ mark: "no", note });

/** Date the Overleaf columns were last checked against overleaf.com. */
export const OVERLEAF_CHECKED_ON = "2026-12-22";

export const OVERLEAF_SOURCES = [
  {
    label: "Overleaf premium features",
    url: "https://docs.overleaf.com/getting-started/free-and-premium-plans/premium-features"
  },
  {
    label: "Overleaf history and versioning",
    url: "https://docs.overleaf.com/writing-and-editing/history-and-versioning"
  },
  { label: "Overleaf plans and pricing", url: "https://www.overleaf.com/user/subscription/plans" }
] as const;

/** Rows shown in the short table on the home page, in this order. */
export const SUMMARY_ROW_IDS = [
  "editors",
  "track-changes",
  "history",
  "cite-search",
  "zotero",
  "storage",
  "cost"
] as const;

const comparison: Record<ContentLocale, ComparisonGroup[]> = {
  id: [
    {
      title: "Kolaborasi",
      rows: [
        { id: "live-edit", feature: "Edit bersama secara langsung", overleafFree: y(), overleafPremium: y(), naskah: y() },
        {
          id: "editors",
          feature: "Kolaborator yang bisa mengedit",
          overleafFree: p("1 orang per proyek"),
          overleafPremium: y("10 orang hingga tak terbatas, tergantung paket"),
          naskah: y("Tidak dibatasi")
        },
        { id: "track-changes", feature: "Lacak perubahan (track changes)", overleafFree: n(), overleafPremium: y(), naskah: y() },
        { id: "comments", feature: "Komentar", overleafFree: y(), overleafPremium: y(), naskah: y("Per baris") }
      ]
    },
    {
      title: "Riwayat dan versi",
      rows: [
        {
          id: "history",
          feature: "Riwayat perubahan",
          overleafFree: p("Hanya 24 jam terakhir"),
          overleafPremium: y("Penuh"),
          naskah: y("Penuh, tanpa batas waktu")
        },
        {
          id: "versions",
          feature: "Versi bernama, bandingkan, pulihkan",
          overleafFree: y(),
          overleafPremium: y(),
          naskah: y("Plus cadangan otomatis sebelum memulihkan")
        },
        {
          id: "version-zip",
          feature: "Unduh versi lama sebagai ZIP",
          overleafFree: p("Hanya 24 jam terakhir dan versi berlabel"),
          overleafPremium: y(),
          naskah: y("Semua versi")
        }
      ]
    },
    {
      title: "Rujukan dan sitasi",
      rows: [
        {
          id: "cite-search",
          feature: "Cari rujukan saat mengetik \\cite{",
          overleafFree: n(),
          overleafPremium: y(),
          naskah: y("Berdasarkan kunci, penulis, judul")
        },
        { id: "zotero", feature: "Sinkron Zotero", overleafFree: n(), overleafPremium: y(), naskah: y() },
        { id: "mendeley", feature: "Sinkron Mendeley dan ReadCube", overleafFree: n(), overleafPremium: y(), naskah: n("Belum") }
      ]
    },
    {
      title: "Kompilasi",
      rows: [
        {
          id: "compile-time",
          feature: "Batas waktu kompilasi",
          overleafFree: p("Batas dasar"),
          overleafPremium: y("24× batas dasar"),
          naskah: y("Hingga 15 menit, di perangkat pengguna")
        },
        {
          id: "engines",
          feature: "Mesin LaTeX",
          overleafFree: y("pdfLaTeX, XeLaTeX, LuaLaTeX"),
          overleafPremium: y("pdfLaTeX, XeLaTeX, LuaLaTeX"),
          naskah: p("pdfLaTeX dan XeLaTeX")
        },
        { id: "typst", feature: "Typst (alternatif LaTeX yang lebih cepat)", overleafFree: n(), overleafPremium: n(), naskah: y() },
        {
          id: "error-hints",
          feature: "Petunjuk perbaikan error LaTeX berbahasa Indonesia",
          overleafFree: n(),
          overleafPremium: n(),
          naskah: y("Termasuk untuk kode hasil AI")
        }
      ]
    },
    {
      title: "Integrasi",
      rows: [
        { id: "git", feature: "Git dan GitHub", overleafFree: n(), overleafPremium: y(), naskah: y() },
        { id: "dropbox", feature: "Sinkron Dropbox", overleafFree: n(), overleafPremium: y(), naskah: n("Tidak direncanakan") },
        { id: "symbols", feature: "Palet simbol matematika", overleafFree: n(), overleafPremium: y(), naskah: y("Untuk LaTeX dan Typst") }
      ]
    },
    {
      title: "Asisten AI",
      rows: [
        {
          id: "ai",
          feature: "Asisten AI di editor",
          overleafFree: p("Kuota dasar"),
          overleafPremium: y("Kuota lebih besar"),
          naskah: y("Memakai penyedia AI pilihan pengguna")
        }
      ]
    },
    {
      title: "Data, akses, dan biaya",
      rows: [
        {
          id: "storage",
          feature: "Tempat penyimpanan dokumen",
          overleafFree: p("Server Overleaf"),
          overleafPremium: p("Server Overleaf"),
          naskah: y("Server FSTI ITK")
        },
        {
          id: "privacy",
          feature: "Privasi bawaan",
          overleafFree: y("Proyek privat"),
          overleafPremium: y("Proyek privat"),
          naskah: y("Proyek privat; admin tidak bisa membaca isi")
        },
        {
          id: "templates",
          feature: "Template penelitian ITK",
          overleafFree: n(),
          overleafPremium: n(),
          naskah: y("Proposal, laporan kemajuan, laporan akhir")
        },
        { id: "login", feature: "Login", overleafFree: p("Akun Overleaf"), overleafPremium: p("Akun Overleaf"), naskah: y("Akun Google ITK") },
        {
          id: "cost",
          feature: "Biaya per pengguna",
          overleafFree: y("Gratis, fitur terbatas"),
          overleafPremium: p("US$98–399 per tahun"),
          naskah: y("Gratis untuk sivitas ITK")
        }
      ]
    }
  ],
  en: [
    {
      title: "Collaboration",
      rows: [
        { id: "live-edit", feature: "Real-time co-editing", overleafFree: y(), overleafPremium: y(), naskah: y() },
        {
          id: "editors",
          feature: "Collaborators who can edit",
          overleafFree: p("1 per project"),
          overleafPremium: y("10 to unlimited, by plan"),
          naskah: y("Unlimited")
        },
        { id: "track-changes", feature: "Track changes", overleafFree: n(), overleafPremium: y(), naskah: y() },
        { id: "comments", feature: "Comments", overleafFree: y(), overleafPremium: y(), naskah: y("Per line") }
      ]
    },
    {
      title: "History and versions",
      rows: [
        {
          id: "history",
          feature: "Change history",
          overleafFree: p("Last 24 hours only"),
          overleafPremium: y("Full"),
          naskah: y("Full, no time limit")
        },
        {
          id: "versions",
          feature: "Named versions, compare, restore",
          overleafFree: y(),
          overleafPremium: y(),
          naskah: y("Plus an automatic backup before restoring")
        },
        {
          id: "version-zip",
          feature: "Download an old version as ZIP",
          overleafFree: p("Last 24 hours and labelled versions"),
          overleafPremium: y(),
          naskah: y("Any version")
        }
      ]
    },
    {
      title: "References and citations",
      rows: [
        {
          id: "cite-search",
          feature: "Reference search while typing \\cite{",
          overleafFree: n(),
          overleafPremium: y(),
          naskah: y("By key, author, title")
        },
        { id: "zotero", feature: "Zotero sync", overleafFree: n(), overleafPremium: y(), naskah: y() },
        { id: "mendeley", feature: "Mendeley and ReadCube sync", overleafFree: n(), overleafPremium: y(), naskah: n("Not yet") }
      ]
    },
    {
      title: "Compilation",
      rows: [
        {
          id: "compile-time",
          feature: "Compile time limit",
          overleafFree: p("Base limit"),
          overleafPremium: y("24× the base limit"),
          naskah: y("Up to 15 minutes, on the user's device")
        },
        {
          id: "engines",
          feature: "LaTeX engines",
          overleafFree: y("pdfLaTeX, XeLaTeX, LuaLaTeX"),
          overleafPremium: y("pdfLaTeX, XeLaTeX, LuaLaTeX"),
          naskah: p("pdfLaTeX and XeLaTeX")
        },
        { id: "typst", feature: "Typst (a faster LaTeX alternative)", overleafFree: n(), overleafPremium: n(), naskah: y() },
        {
          id: "error-hints",
          feature: "LaTeX error hints in Indonesian",
          overleafFree: n(),
          overleafPremium: n(),
          naskah: y("Including AI-generated code")
        }
      ]
    },
    {
      title: "Integrations",
      rows: [
        { id: "git", feature: "Git and GitHub", overleafFree: n(), overleafPremium: y(), naskah: y() },
        { id: "dropbox", feature: "Dropbox sync", overleafFree: n(), overleafPremium: y(), naskah: n("Not planned") },
        { id: "symbols", feature: "Math symbol palette", overleafFree: n(), overleafPremium: y(), naskah: y("For LaTeX and Typst") }
      ]
    },
    {
      title: "AI assistant",
      rows: [
        {
          id: "ai",
          feature: "AI assistant in the editor",
          overleafFree: p("Basic quota"),
          overleafPremium: y("Larger quota"),
          naskah: y("Uses the AI provider the user chooses")
        }
      ]
    },
    {
      title: "Data, access, and cost",
      rows: [
        {
          id: "storage",
          feature: "Where documents are stored",
          overleafFree: p("Overleaf servers"),
          overleafPremium: p("Overleaf servers"),
          naskah: y("FSTI ITK server")
        },
        {
          id: "privacy",
          feature: "Default privacy",
          overleafFree: y("Private projects"),
          overleafPremium: y("Private projects"),
          naskah: y("Private projects; admins cannot read content")
        },
        {
          id: "templates",
          feature: "ITK research templates",
          overleafFree: n(),
          overleafPremium: n(),
          naskah: y("Proposal, progress and final reports")
        },
        { id: "login", feature: "Sign-in", overleafFree: p("Overleaf account"), overleafPremium: p("Overleaf account"), naskah: y("ITK Google account") },
        {
          id: "cost",
          feature: "Cost per user",
          overleafFree: y("Free, limited features"),
          overleafPremium: p("US$98–399 per year"),
          naskah: y("Free for the ITK community")
        }
      ]
    }
  ]
};

export function comparisonGroups(locale: ContentLocale): ComparisonGroup[] {
  return comparison[locale];
}

export function summaryRows(locale: ContentLocale): ComparisonRow[] {
  const rows = new Map(comparison[locale].flatMap((group) => group.rows).map((row) => [row.id, row]));
  return SUMMARY_ROW_IDS.map((id) => {
    const row = rows.get(id);
    if (!row) throw new Error(`Comparison row ${id} is missing`);
    return row;
  });
}

export type OverleafPlan = { name: string; perYear: string; perMonth: string; includes: string };

export const overleafPlans: Record<ContentLocale, OverleafPlan[]> = {
  id: [
    { name: "Free", perYear: "US$0", perMonth: "US$0", includes: "1 kolaborator per proyek, kuota AI dasar, batas kompilasi dasar" },
    { name: "Student", perYear: "US$98", perMonth: "US$8,25", includes: "10 kolaborator, 24× batas kompilasi; wajib verifikasi mahasiswa" },
    { name: "Standard", perYear: "US$199", perMonth: "US$16,75", includes: "10 kolaborator, kuota AI lebih besar, 24× batas kompilasi, pustaka rujukan" },
    { name: "Pro", perYear: "US$399", perMonth: "US$33,25", includes: "Kolaborator tak terbatas, kuota AI maksimal, ruang kerja grup" }
  ],
  en: [
    { name: "Free", perYear: "US$0", perMonth: "US$0", includes: "1 collaborator per project, basic AI quota, base compile limit" },
    { name: "Student", perYear: "US$98", perMonth: "US$8.25", includes: "10 collaborators, 24× compile limit; student verification required" },
    { name: "Standard", perYear: "US$199", perMonth: "US$16.75", includes: "10 collaborators, larger AI quota, 24× compile limit, reference libraries" },
    { name: "Pro", perYear: "US$399", perMonth: "US$33.25", includes: "Unlimited collaborators, maximum AI quota, group workspace" }
  ]
};

type Copy = {
  heroNotes: string[];
  featuresTitle: string;
  featuresLead: string;
  compareTitle: string;
  compareLead: string;
  compareMore: string;
  columnFeature: string;
  columnFree: string;
  columnPremium: string;
  columnNaskah: string;
  legendYes: string;
  legendPartial: string;
  legendNo: string;
  sourceNote: (date: string) => string;
  closingTitle: string;
  closingBody: string;
  closingAction: string;
  institutionBody: string;
  itkLogoAlt: string;
  fstiLogoAlt: string;
  comparePageTitle: string;
  comparePageLead: string;
  pricesTitle: string;
  pricesLead: string;
  pricesPlan: string;
  pricesYear: string;
  pricesMonth: string;
  pricesIncludes: string;
  pricesNote: string;
  downloadPdf: string;
  downloadPdfHint: string;
  sourcesTitle: string;
  sourcesNote: string;
  signInShowcaseTitle: string;
  signInShowcaseLead: string;
  signInWho: string;
  signInWhy: string;
  showcasePause: string;
  showcasePlay: string;
};

export const landingCopy: Record<ContentLocale, Copy> = {
  id: {
    heroNotes: ["Gratis untuk sivitas ITK", "Masuk dengan akun Google ITK", "Data tersimpan di server FSTI"],
    featuresTitle: "Fitur kelas premium, tanpa langganan",
    featuresLead: "Yang biasanya hanya ada di paket berbayar tersedia untuk semua dosen, staf, dan mahasiswa ITK.",
    compareTitle: "Naskah FSTI dibanding Overleaf",
    compareLead: "Ringkasan fitur yang paling sering ditanyakan. Perbandingan lengkap ada di halaman tersendiri.",
    compareMore: "Lihat perbandingan lengkap",
    columnFeature: "Fitur",
    columnFree: "Overleaf Gratis",
    columnPremium: "Overleaf Premium",
    columnNaskah: "Naskah FSTI",
    legendYes: "tersedia",
    legendPartial: "sebagian atau terbatas",
    legendNo: "tidak tersedia",
    sourceNote: (date) =>
      `Data Overleaf diambil dari situs resminya pada ${date}. Paket, harga, dan batas Overleaf dapat berubah sewaktu-waktu.`,
    closingTitle: "Siap menulis?",
    closingBody: "Masuk dengan akun Google ITK Anda. Tidak perlu mendaftar atau memasang apa pun.",
    closingAction: "Masuk dengan akun ITK",
    institutionBody: "Dikembangkan dan dikelola oleh Fakultas Sains dan Teknologi Informasi (FSTI), Institut Teknologi Kalimantan.",
    itkLogoAlt: "Lambang Institut Teknologi Kalimantan",
    fstiLogoAlt: "#FSTIPrestasi, Fakultas Sains dan Teknologi Informasi ITK",
    comparePageTitle: "Naskah FSTI dan Overleaf",
    comparePageLead:
      "Perbandingan fitur Naskah FSTI dengan paket gratis dan premium Overleaf, termasuk hal yang belum dimiliki Naskah FSTI.",
    pricesTitle: "Harga langganan Overleaf",
    pricesLead: "Harga tahunan per pengguna menurut halaman harga resmi Overleaf. Naskah FSTI tidak memungut biaya lisensi.",
    pricesPlan: "Paket",
    pricesYear: "Per tahun",
    pricesMonth: "Setara per bulan",
    pricesIncludes: "Isi utama",
    pricesNote:
      "Overleaf juga menawarkan lisensi grup dan institusi melalui tim penjualannya. Kolom Overleaf Premium di tabel atas merangkum paket Student, Standard, dan Pro.",
    downloadPdf: "Unduh versi PDF",
    downloadPdfHint: "Ringkasan 6 halaman untuk rapat dan presentasi.",
    sourcesTitle: "Sumber",
    sourcesNote: "Data Naskah FSTI berdasarkan versi yang sedang berjalan di layanan ini.",
    signInShowcaseTitle: "Satu tempat untuk naskah penelitian dan bahan ajar",
    signInShowcaseLead: "LaTeX dan Typst, dengan pratinjau PDF langsung di browser.",
    signInWho: "Gunakan email @lecturer, @staff, atau @student.itk.ac.id.",
    signInWhy: "Kenapa Naskah FSTI?",
    showcasePause: "Jeda tur fitur",
    showcasePlay: "Putar tur fitur"
  },
  en: {
    heroNotes: ["Free for the ITK community", "Sign in with your ITK Google account", "Data stays on the FSTI server"],
    featuresTitle: "Premium-grade features, no subscription",
    featuresLead: "What usually sits behind a paid plan is available to every ITK lecturer, staff member, and student.",
    compareTitle: "Naskah FSTI compared with Overleaf",
    compareLead: "A summary of the most-asked features. The full comparison has its own page.",
    compareMore: "See the full comparison",
    columnFeature: "Feature",
    columnFree: "Overleaf Free",
    columnPremium: "Overleaf Premium",
    columnNaskah: "Naskah FSTI",
    legendYes: "available",
    legendPartial: "partial or limited",
    legendNo: "not available",
    sourceNote: (date) =>
      `Overleaf data was taken from its official website on ${date}. Overleaf plans, prices, and limits may change at any time.`,
    closingTitle: "Ready to write?",
    closingBody: "Sign in with your ITK Google account. Nothing to register or install.",
    closingAction: "Sign in with your ITK account",
    institutionBody: "Built and run by the Faculty of Science and Information Technology (FSTI), Institut Teknologi Kalimantan.",
    itkLogoAlt: "Institut Teknologi Kalimantan seal",
    fstiLogoAlt: "#FSTIPrestasi, Faculty of Science and Information Technology, ITK",
    comparePageTitle: "Naskah FSTI and Overleaf",
    comparePageLead:
      "How Naskah FSTI compares with Overleaf's free and premium plans, including what Naskah FSTI does not offer yet.",
    pricesTitle: "Overleaf subscription prices",
    pricesLead: "Yearly price per user from Overleaf's official pricing page. Naskah FSTI charges no license fee.",
    pricesPlan: "Plan",
    pricesYear: "Per year",
    pricesMonth: "Per month",
    pricesIncludes: "Highlights",
    pricesNote:
      "Overleaf also sells group and institutional licenses through its sales team. The Overleaf Premium column above summarizes the Student, Standard, and Pro plans.",
    downloadPdf: "Download as PDF",
    downloadPdfHint: "A 6-page summary in Indonesian for meetings and presentations.",
    sourcesTitle: "Sources",
    sourcesNote: "Naskah FSTI data reflects the version currently running on this service.",
    signInShowcaseTitle: "One place for research manuscripts and teaching materials",
    signInShowcaseLead: "LaTeX and Typst, with a live PDF preview right in the browser.",
    signInWho: "Use your @lecturer, @staff, or @student.itk.ac.id email.",
    signInWhy: "Why Naskah FSTI?",
    showcasePause: "Pause the feature tour",
    showcasePlay: "Play the feature tour"
  }
};

/** The three product demos, in the order of experience.landing.highlights. */
export type DemoId = "cite" | "review" | "history";
export const DEMO_ORDER: readonly DemoId[] = ["cite", "review", "history"];

export type DemoScenes = {
  cite: { file: string; lines: [string, string]; prefix: string; typed: string; options: Array<[string, string]> };
  review: { before: string; removed: string; added: string; after: string; author: string; comment: string; accept: string; reject: string };
  history: { title: string; rows: Array<[string, string, string?]>; download: string; done: string };
};

/** Tab label of each demo; headings and captions come from experience.landing.highlights. */
export const demoTabs: Record<ContentLocale, Record<DemoId, string>> = {
  id: { cite: "Rujukan", review: "Lacak perubahan", history: "Riwayat" },
  en: { cite: "References", review: "Track changes", history: "History" }
};

/** Sample document content drawn inside each demo. */
export const demoScenes: Record<ContentLocale, DemoScenes> = {
  id: {
    cite: {
      file: "bab2.tex",
      lines: ["Curah hujan harian di Balikpapan dimodelkan", "dengan regresi linear berganda"],
      prefix: "~\\cite{",
      typed: "hid",
      options: [
        ["hidayat2024", "Hidayat dkk. · 2024 · Prediksi curah hujan pesisir"],
        ["hidayati2021", "Hidayati · 2021 · Regresi linear untuk data iklim"],
        ["rahmah2019hidro", "Rahmah, Hidayat · 2019 · Hidrologi Kalimantan"]
      ]
    },
    review: {
      before: "Data diambil dari stasiun ",
      removed: "BMKG Sepinggan",
      added: "Meteorologi Sultan Aji Muhammad Sulaiman",
      after: " selama periode 2015–2024.",
      author: "Aidil",
      comment: "Pakai nama stasiun yang lengkap, ya.",
      accept: "Terima",
      reject: "Tolak"
    },
    history: {
      title: "Riwayat",
      rows: [
        ["Hari ini, 14.20", "Pembaruan daring"],
        ["Hari ini, 10.05", "Pembaruan daring", "Draf untuk reviewer"],
        ["Kemarin, 16.40", "Pembaruan daring"],
        ["20 Des, 09.12", "Proyek dibuat", "Proposal awal"]
      ],
      download: "Unduh ZIP versi ini",
      done: "ZIP tersimpan"
    }
  },
  en: {
    cite: {
      file: "chapter2.tex",
      lines: ["Daily rainfall in Balikpapan is modelled", "with multiple linear regression"],
      prefix: "~\\cite{",
      typed: "hid",
      options: [
        ["hidayat2024", "Hidayat et al. · 2024 · Coastal rainfall prediction"],
        ["hidayati2021", "Hidayati · 2021 · Linear regression for climate data"],
        ["rahmah2019hidro", "Rahmah, Hidayat · 2019 · Hydrology of Kalimantan"]
      ]
    },
    review: {
      before: "Data was taken from the ",
      removed: "Sepinggan BMKG",
      added: "Sultan Aji Muhammad Sulaiman Meteorological",
      after: " station for 2015–2024.",
      author: "Aidil",
      comment: "Please use the full station name.",
      accept: "Accept",
      reject: "Reject"
    },
    history: {
      title: "History",
      rows: [
        ["Today, 14:20", "Online updates"],
        ["Today, 10:05", "Online updates", "Draft for reviewers"],
        ["Yesterday, 16:40", "Online updates"],
        ["20 Dec, 09:12", "Project created", "First proposal"]
      ],
      download: "Download this version as ZIP",
      done: "ZIP saved"
    }
  }
};
