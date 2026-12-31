export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "mindcard:theme";

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

export function readStoredTheme(): ThemePreference {
  if (typeof window === "undefined") return "system";
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isThemePreference(stored) ? stored : "system";
  } catch {
    return "system";
  }
}

export function writeStoredTheme(preference: ThemePreference): void {
  if (typeof window === "undefined") return;
  try {
    if (preference === "system") {
      window.localStorage.removeItem(THEME_STORAGE_KEY);
    } else {
      window.localStorage.setItem(THEME_STORAGE_KEY, preference);
    }
  } catch {
    // Storage can be unavailable in private browsing contexts.
  }
}

export function systemTheme(): ResolvedTheme {
  if (typeof window === "undefined" || !window.matchMedia) return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
  return preference === "system" ? systemTheme() : preference;
}

export function applyTheme(theme: ResolvedTheme): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
}

export type PaletteName = "neutral" | "slate" | "stone" | "calm" | "classic";

/** Menu order: most recommended first. */
export const PALETTE_NAMES: readonly PaletteName[] = [
  "neutral",
  "slate",
  "stone",
  "calm",
  "classic",
];

export const PALETTE_STORAGE_KEY = "mindcard:palette";
export const DEFAULT_PALETTE: PaletteName = "neutral";

export function isPaletteName(value: unknown): value is PaletteName {
  return typeof value === "string" && (PALETTE_NAMES as readonly string[]).includes(value);
}

export function readStoredPalette(): PaletteName {
  if (typeof window === "undefined") return DEFAULT_PALETTE;
  try {
    const stored = window.localStorage.getItem(PALETTE_STORAGE_KEY);
    return isPaletteName(stored) ? stored : DEFAULT_PALETTE;
  } catch {
    return DEFAULT_PALETTE;
  }
}

export function writeStoredPalette(palette: PaletteName): void {
  if (typeof window === "undefined") return;
  try {
    if (palette === DEFAULT_PALETTE) {
      window.localStorage.removeItem(PALETTE_STORAGE_KEY);
    } else {
      window.localStorage.setItem(PALETTE_STORAGE_KEY, palette);
    }
  } catch {
    // Storage can be unavailable in private browsing contexts.
  }
}

export function applyPalette(palette: PaletteName): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.palette = palette;
}

export function readDocumentPalette(): PaletteName {
  if (typeof document === "undefined") return DEFAULT_PALETTE;
  const value = document.documentElement.dataset.palette;
  return isPaletteName(value) ? value : DEFAULT_PALETTE;
}

/** Runs before hydration so the first paint already uses the saved theme and palette. */
export const THEME_BOOT_SCRIPT = `(function(){var d=document.documentElement;try{var p=localStorage.getItem("${PALETTE_STORAGE_KEY}");d.dataset.palette=${JSON.stringify(PALETTE_NAMES)}.indexOf(p)>-1?p:"${DEFAULT_PALETTE}";}catch(e){d.dataset.palette="${DEFAULT_PALETTE}";}try{var k="${THEME_STORAGE_KEY}";var s=localStorage.getItem(k);var t=s==="light"||s==="dark"?s:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");d.dataset.theme=t;d.style.colorScheme=t;}catch(e){d.dataset.theme="light";}})();`;

export function readDocumentTheme(): ResolvedTheme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}
