// Patient settings: accessibility display modes and interface language. Changes apply
// straight away and are saved on this device.
import { useState } from "react";
import { LanguageSelector } from "../../components/accessibility/LanguageSelector";
import { SettingChoice } from "../../components/accessibility/SettingChoice";
import { Icon } from "../../components/Icon";
import { button, panel } from "../../components/ui";
import { useI18n } from "../../i18n/I18nProvider";
import { INTERFACE_LANGUAGE_CODES, INTERFACE_LANGUAGES } from "../../i18n/languages";
import type { AccessibilitySettings } from "../../lib/accessibilitySettings";

export function SettingsPage({
  settings,
  onChange,
  onReset,
  onLanguageChange,
}: {
  settings: AccessibilitySettings;
  onChange: <K extends keyof AccessibilitySettings>(
    key: K,
    value: AccessibilitySettings[K],
  ) => void;
  onReset: () => void;
  onLanguageChange: (code: string) => void;
}) {
  const { t, language, nameOf } = useI18n();
  const [status, setStatus] = useState("");
  const set = <K extends keyof AccessibilitySettings>(key: K, value: AccessibilitySettings[K]) => {
    onChange(key, value);
    setStatus(t("settings.saved"));
  };
  const section = `${panel} p-5 md:p-6`;

  return (
    <section aria-labelledby="settings-title" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="settings-title" className="text-2xl font-semibold">
            {t("settings.title")}
          </h2>
          <p className="mt-2 max-w-prose text-base text-slate-600">{t("settings.intro")}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            onReset();
            setStatus(t("settings.resetDone"));
          }}
          className={`${button} border border-slate-300 bg-white text-slate-800`}
        >
          <Icon name="repeat" />
          {t("settings.reset")}
        </button>
      </div>

      <div className={section}>
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-teal-800">
          {t("settings.display")}
        </h3>
        <div className="space-y-6">
          <SettingChoice
            legend={t("settings.theme")}
            value={settings.theme}
            onChange={(v) => set("theme", v)}
            options={[
              { value: "light", label: t("settings.themeLight"), preview: <Swatch dark={false} /> },
              { value: "dark", label: t("settings.themeDark"), preview: <Swatch dark /> },
              { value: "system", label: t("settings.themeSystem"), preview: <Swatch split /> },
            ]}
          />
          <SettingChoice
            legend={t("settings.textSize")}
            value={settings.textSize}
            onChange={(v) => set("textSize", v)}
            options={[
              {
                value: "default",
                label: t("settings.textDefault"),
                preview: <Sample size="text-base" />,
              },
              {
                value: "large",
                label: t("settings.textLarge"),
                preview: <Sample size="text-lg" />,
              },
              {
                value: "larger",
                label: t("settings.textLarger"),
                preview: <Sample size="text-2xl" />,
              },
            ]}
          />
          <SettingChoice
            legend={t("settings.contrast")}
            help={t("settings.contrastHelp")}
            value={settings.contrast}
            onChange={(v) => set("contrast", v)}
            options={[
              { value: "standard", label: t("settings.contrastStandard") },
              { value: "high", label: t("settings.contrastHigh") },
            ]}
          />
        </div>
      </div>

      <div className={section}>
        <h3 className="mb-4 text-sm font-semibold uppercase tracking-wide text-teal-800">
          {t("settings.reading")}
        </h3>
        <div className="space-y-6">
          <SettingChoice
            legend={t("settings.spacing")}
            help={t("settings.spacingHelp")}
            value={settings.spacing}
            onChange={(v) => set("spacing", v)}
            options={[
              { value: "standard", label: t("settings.spacingStandard") },
              { value: "wide", label: t("settings.spacingWide") },
            ]}
          />
          <SettingChoice
            legend={t("settings.motion")}
            help={t("settings.motionHelp")}
            value={settings.motion}
            onChange={(v) => set("motion", v)}
            options={[
              { value: "system", label: t("settings.motionSystem") },
              { value: "reduce", label: t("settings.motionReduce") },
            ]}
          />
        </div>
      </div>

      <div className={section}>
        <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-teal-800">
          {t("settings.language")}
        </h3>
        <p className="mb-3 text-sm text-slate-600">{t("settings.languageHelp")}</p>
        <LanguageSelector
          id="settings-language"
          label={t("settings.language")}
          value={language}
          onChange={onLanguageChange}
          options={INTERFACE_LANGUAGE_CODES.map((code) => ({
            code,
            nativeName: INTERFACE_LANGUAGES[code].nativeName,
            localizedName: code === language ? undefined : nameOf(code),
          }))}
        />
      </div>

      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
    </section>
  );
}

function Sample({ size }: { size: string }) {
  return <span className={`${size} font-semibold leading-none`}>Aa</span>;
}

/** Fixed colours on purpose: it previews a theme, so it must not follow the current one. */
function Swatch({ dark = false, split = false }: { dark?: boolean; split?: boolean }) {
  return (
    <span
      className="block h-7 w-10 overflow-hidden rounded-md border"
      style={{ borderColor: "#94a3b8" }}
    >
      {split ? (
        <span className="flex h-full">
          <span className="w-1/2" style={{ background: "#ffffff" }} />
          <span className="w-1/2" style={{ background: "#0f1c19" }} />
        </span>
      ) : (
        <span
          className="flex h-full items-center justify-center text-[10px] font-bold"
          style={{ background: dark ? "#0f1c19" : "#ffffff", color: dark ? "#9fe3d4" : "#115e59" }}
        >
          Aa
        </span>
      )}
    </span>
  );
}
