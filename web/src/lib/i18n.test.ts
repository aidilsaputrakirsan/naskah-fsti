import { afterEach, describe, expect, it, vi } from "vitest";
import { distributionDefaultLocale } from "../../distributionBuildConfig";
import {
  DEFAULT_LOCALE,
  UI_LOCALE_STORAGE_KEY,
  apiStatusMessage,
  interpolateTranslation,
  localizeApiErrorDetail,
  localizeClientError,
  readStoredLocale,
  translate,
  translationKeys,
  writeStoredLocale
} from "@/lib/i18n";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("translation catalogs", () => {
  it("keeps English and Simplified Chinese keys aligned", () => {
    expect(translationKeys("zh-CN")).toEqual(translationKeys("en"));
  });

  it("keeps Indonesian keys aligned with English", () => {
    expect(translationKeys("id")).toEqual(translationKeys("en"));
  });

  it("keeps every placeholder in Indonesian translations", () => {
    const placeholders = (value: string) =>
      (value.match(/\{[a-zA-Z0-9_]+\}/g) ?? []).sort().join(",");
    for (const key of translationKeys("en")) {
      expect(placeholders(translate("id", key)), key).toBe(placeholders(translate("en", key)));
    }
  });

  it("interpolates supplied values and preserves missing placeholders", () => {
    expect(
      interpolateTranslation("{first}/{second}/{missing}", {
        first: "a",
        second: 2
      })
    ).toBe("a/2/{missing}");
  });

  it("returns an unknown translation key as the fallback", () => {
    expect(translate("zh-CN", "missing.key")).toBe("missing.key");
  });
});

describe("locale persistence", () => {
  it("prefers a stored locale over browser language", () => {
    vi.stubGlobal("window", {
      localStorage: { getItem: () => "en" },
      navigator: { language: "zh-CN", languages: ["zh-CN"] }
    });
    expect(readStoredLocale()).toBe("en");
  });

  it("defaults to the distribution locale regardless of browser language", () => {
    vi.stubGlobal("window", {
      localStorage: { getItem: () => null },
      navigator: { language: "zh-CN", languages: ["zh-CN", "zh-TW"] }
    });
    expect(readStoredLocale()).toBe(DEFAULT_LOCALE);
  });

  it("uses Indonesian for Naskah FSTI and English for other distributions", () => {
    expect(distributionDefaultLocale("naskah-fsti")).toBe("id");
    expect(distributionDefaultLocale("community")).toBe("en");
  });

  it("keeps a stored Indonesian or Chinese preference", () => {
    vi.stubGlobal("window", {
      localStorage: { getItem: () => "id" },
      navigator: { language: "en", languages: ["en"] }
    });
    expect(readStoredLocale()).toBe("id");
    vi.stubGlobal("window", {
      localStorage: { getItem: () => "zh-CN" },
      navigator: { language: "en", languages: ["en"] }
    });
    expect(readStoredLocale()).toBe("zh-CN");
  });

  it("stores an explicit locale", () => {
    const setItem = vi.fn();
    vi.stubGlobal("window", {
      localStorage: { setItem },
      navigator: { language: "en", languages: ["en"] }
    });
    writeStoredLocale("zh-CN");
    expect(setItem).toHaveBeenCalledWith(UI_LOCALE_STORAGE_KEY, "zh-CN");
  });
});

describe("localized errors", () => {
  it("localizes HTTP status fallbacks", () => {
    expect(apiStatusMessage("zh-CN", 403)).toBe(
      translate("zh-CN", "api.status.forbidden")
    );
    expect(apiStatusMessage("en", 404)).toBe(
      translate("en", "api.status.notFound")
    );
  });

  it("localizes semantic API codes and hides unknown English details in Chinese", () => {
    expect(
      localizeApiErrorDetail(
        "zh-CN",
        "auth_credentials_invalid",
        "Server wording may change",
        401
      )
    ).toBe(translate("zh-CN", "api.error.authCredentialsInvalid"));
    expect(
      localizeApiErrorDetail("zh-CN", "template_required", "Server wording", 409)
    ).toBe(translate("zh-CN", "api.error.templateRequired"));
    expect(
      localizeApiErrorDetail("zh-CN", "project_content_changed", "Server wording", 409)
    ).toBe(translate("zh-CN", "api.error.projectContentChanged"));
    expect(
      localizeApiErrorDetail(
        "zh-CN",
        "external_git_authorization_required",
        "Server wording",
        428
      )
    ).toBe(translate("zh-CN", "api.error.externalGitAuthorizationRequired"));
    expect(localizeApiErrorDetail("zh-CN", null, "Database exploded", 500)).toBe(
      apiStatusMessage("zh-CN", 500)
    );
    expect(localizeApiErrorDetail("en", null, "Database exploded", 500)).toBe("Database exploded");
  });

  it("localizes known browser runtime errors", () => {
    const knownError = "PDF export failed";
    const parameterizedError = "Canvas context is unavailable for Typst page 4";
    expect(localizeClientError("zh-CN", knownError)).not.toBe(knownError);
    expect(localizeClientError("zh-CN", parameterizedError)).not.toBe(
      parameterizedError
    );
    expect(localizeClientError("en", knownError)).toBe(knownError);
    expect(localizeClientError("id", knownError)).toBe("Ekspor PDF gagal");
    expect(localizeClientError("id", parameterizedError)).toBe(
      "Konteks Canvas tidak tersedia untuk halaman Typst 4"
    );
  });

  it("localizes API errors and hides unknown English details in Indonesian", () => {
    expect(
      localizeApiErrorDetail("id", "project_not_found", "Server wording", 404)
    ).toBe("Proyek tidak ditemukan");
    expect(localizeApiErrorDetail("id", null, "Token label is required", 400)).toBe(
      "Label token wajib diisi"
    );
    expect(localizeApiErrorDetail("id", null, "Database exploded", 500)).toBe(
      "Kesalahan server"
    );
  });
});
