// Naskah FSTI: compact storage meter at the foot of the project sidebar.
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { getMyStorage } from "@/lib/api";
import type { Translator } from "@/lib/i18n";
import { formatBytes, usageRatio } from "./formatBytes";

export function StorageSidebarMeter({ locale, t }: { locale: string; t: Translator }) {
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
  const used = formatBytes(usage.used_bytes, locale);
  return (
    <Link to="/profile" className="naskah-sidebar-storage" title={t("projects.storageDetails")}>
      <span className="naskah-sidebar-storage-head">
        <span>{t("storage.title")}</span>
        <span className="naskah-sidebar-storage-value">
          {quota === null
            ? t("storage.usedUnlimited", { used })
            : t("storage.usedOf", { used, quota: formatBytes(quota, locale) })}
        </span>
      </span>
      {quota !== null && (
        <span
          className={`storage-meter storage-meter-${level}`}
          role="meter"
          aria-label={t("storage.title")}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(ratio * 100)}
        >
          <span style={{ width: `${Math.max(ratio * 100, ratio > 0 ? 1 : 0)}%` }} />
        </span>
      )}
    </Link>
  );
}
