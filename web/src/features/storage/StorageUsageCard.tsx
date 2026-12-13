// Naskah FSTI: how much of the account's storage quota is in use.
import { useQuery } from "@tanstack/react-query";
import { HardDrive } from "lucide-react";
import { UiCard, UiSectionHeading } from "@/components/ui";
import { getMyStorage } from "@/lib/api";
import type { Translator } from "@/lib/i18n";
import { formatBytes, usageRatio } from "./formatBytes";

export function StorageUsageCard({ locale, t }: { locale: string; t: Translator }) {
  const storageQuery = useQuery({
    queryKey: ["my-storage"],
    queryFn: getMyStorage,
    retry: false
  });
  const usage = storageQuery.data;
  if (!usage) return null;
  const quota = usage.quota_bytes ?? null;
  const ratio = usageRatio(usage.used_bytes, quota);
  const level = ratio >= 0.95 ? "full" : ratio >= 0.8 ? "high" : "normal";
  return (
    <UiCard className="storage-usage-card">
      <UiSectionHeading
        headingLevel={2}
        icon={<HardDrive size={18} aria-hidden />}
        title={t("storage.title")}
      />
      <p className="storage-usage-summary">
        {quota === null
          ? t("storage.usedUnlimited", { used: formatBytes(usage.used_bytes, locale) })
          : t("storage.usedOf", {
              used: formatBytes(usage.used_bytes, locale),
              quota: formatBytes(quota, locale)
            })}
      </p>
      {quota !== null && (
        <div
          className={`storage-meter storage-meter-${level}`}
          role="meter"
          aria-label={t("storage.title")}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(ratio * 100)}
        >
          <span style={{ width: `${Math.max(ratio * 100, ratio > 0 ? 1 : 0)}%` }} />
        </div>
      )}
      <small className="storage-usage-note">
        {level === "full" ? t("storage.fullNote") : t("storage.note")}
      </small>
    </UiCard>
  );
}
