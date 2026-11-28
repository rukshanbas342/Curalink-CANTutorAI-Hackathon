// Patient display settings: colour theme, text size, contrast, reading spacing and motion.
// Saved on this device. The patient app root applies them as data-* attributes (styles in
// index.css); text size scales the root font size, so every rem-based size grows with it.
import { useEffect, useState } from "react";
import { usePersistentState } from "./usePersistentState";

export type ThemeSetting = "light" | "dark" | "system";
export type TextSizeSetting = "default" | "large" | "larger";
export type ContrastSetting = "standard" | "high";
export type SpacingSetting = "standard" | "wide";
export type MotionSetting = "system" | "reduce";

export type AccessibilitySettings = {
  theme: ThemeSetting;
  textSize: TextSizeSetting;
  contrast: ContrastSetting;
  spacing: SpacingSetting;
  motion: MotionSetting;
};

export const DEFAULT_SETTINGS: AccessibilitySettings = {
  theme: "light",
  textSize: "default",
  contrast: "standard",
  spacing: "standard",
  motion: "system",
};

const ROOT_FONT_SIZE: Record<TextSizeSetting, string> = {
  default: "100%",
  large: "112.5%",
  larger: "125%",
};

const ALLOWED: { [K in keyof AccessibilitySettings]: readonly AccessibilitySettings[K][] } = {
  theme: ["light", "dark", "system"],
  textSize: ["default", "large", "larger"],
  contrast: ["standard", "high"],
  spacing: ["standard", "wide"],
  motion: ["system", "reduce"],
};

/** Ignore unknown or tampered values from storage. */
function sanitize(value: Partial<AccessibilitySettings> | null): AccessibilitySettings {
  const out = { ...DEFAULT_SETTINGS };
  for (const key of Object.keys(ALLOWED) as (keyof AccessibilitySettings)[]) {
    const v = value?.[key];
    if ((ALLOWED[key] as readonly unknown[]).includes(v)) (out as Record<string, unknown>)[key] = v;
  }
  return out;
}

function usePrefersDark() {
  const query = "(prefers-color-scheme: dark)";
  const [dark, setDark] = useState(
    () => typeof window !== "undefined" && !!window.matchMedia?.(query).matches,
  );
  useEffect(() => {
    const media = window.matchMedia?.(query);
    if (!media) return;
    const update = () => setDark(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return dark;
}

export function useAccessibilitySettings() {
  const [stored, setStored] = usePersistentState<Partial<AccessibilitySettings>>(
    "curalink-accessibility",
    DEFAULT_SETTINGS,
  );
  const settings = sanitize(stored);
  const prefersDark = usePrefersDark();
  const resolvedTheme: "light" | "dark" =
    settings.theme === "system" ? (prefersDark ? "dark" : "light") : settings.theme;

  // Text size and the browser's own colour scheme live on <html>; restore them when the
  // patient app unmounts (e.g. switching to the doctor view).
  useEffect(() => {
    const root = document.documentElement;
    const previous = { fontSize: root.style.fontSize, colorScheme: root.style.colorScheme };
    root.style.fontSize = ROOT_FONT_SIZE[settings.textSize];
    root.style.colorScheme = resolvedTheme;
    return () => {
      root.style.fontSize = previous.fontSize;
      root.style.colorScheme = previous.colorScheme;
    };
  }, [settings.textSize, resolvedTheme]);

  return {
    settings,
    resolvedTheme,
    update: <K extends keyof AccessibilitySettings>(key: K, value: AccessibilitySettings[K]) =>
      setStored({ ...settings, [key]: value }),
    reset: () => setStored(DEFAULT_SETTINGS),
    /** Attributes for the patient app's root element. */
    rootAttributes: {
      "data-theme": resolvedTheme,
      "data-contrast": settings.contrast,
      "data-spacing": settings.spacing,
      "data-motion": settings.motion,
    },
  };
}
