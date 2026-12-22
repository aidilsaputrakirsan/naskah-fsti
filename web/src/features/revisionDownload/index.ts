// Naskah FSTI: save one revision of a project as a ZIP file named after the
// project and the revision's local date and time.

import { downloadRevisionArchive } from "@/lib/api";

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function revisionArchiveFileName(projectName: string, createdAt: string | undefined, revisionId: string): string {
  const base =
    projectName
      .trim()
      .replace(/[\\/:*?"<>|]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .trim() || "project";
  const date = createdAt ? new Date(createdAt) : null;
  const stamp =
    date && !Number.isNaN(date.getTime())
      ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}`
      : revisionId.slice(0, 8);
  return `${base}-${stamp}.zip`;
}

export async function saveRevisionArchive(
  projectId: string,
  revisionId: string,
  fileName: string,
  fetchArchive: typeof downloadRevisionArchive = downloadRevisionArchive
): Promise<void> {
  const blob = await fetchArchive(projectId, revisionId);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}
