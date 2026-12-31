import {
  DEFAULT_PALETTE,
  PALETTE_NAMES,
  PALETTE_STORAGE_KEY,
  readStoredPalette,
  THEME_BOOT_SCRIPT,
  writeStoredPalette,
  isThemePreference,
  readStoredTheme,
  resolveTheme,
  THEME_STORAGE_KEY,
  writeStoredTheme,
} from "./theme";

describe("theme preferences", () => {
  beforeEach(() => window.localStorage.clear());

  it("accepts only the three supported preferences", () => {
    expect(isThemePreference("light")).toBe(true);
    expect(isThemePreference("dark")).toBe(true);
    expect(isThemePreference("system")).toBe(true);
    expect(isThemePreference("sepia")).toBe(false);
    expect(isThemePreference(null)).toBe(false);
  });

  it("falls back to system when storage is empty or corrupted", () => {
    expect(readStoredTheme()).toBe("system");
    window.localStorage.setItem(THEME_STORAGE_KEY, "weird");
    expect(readStoredTheme()).toBe("system");
  });

  it("persists explicit choices and clears the key for system", () => {
    writeStoredTheme("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(readStoredTheme()).toBe("dark");

    writeStoredTheme("system");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it("resolves system to the OS preference and leaves explicit themes alone", () => {
    expect(resolveTheme("light")).toBe("light");
    expect(resolveTheme("dark")).toBe("dark");
    // The jsdom matchMedia stub reports a light OS theme.
    expect(resolveTheme("system")).toBe("light");
  });
});

describe("color palettes", () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.palette;
  });

  it("defaults to Neutral, lists palettes by recommendation and ignores unknown values", () => {
    expect(DEFAULT_PALETTE).toBe("neutral");
    expect(PALETTE_NAMES).toEqual(["neutral", "slate", "stone"]);
    // Retired palettes fall back to the default.
    window.localStorage.setItem(PALETTE_STORAGE_KEY, "calm");
    expect(readStoredPalette()).toBe("neutral");
    expect(readStoredPalette()).toBe("neutral");
    window.localStorage.setItem(PALETTE_STORAGE_KEY, "neon");
    expect(readStoredPalette()).toBe("neutral");
    window.localStorage.setItem(PALETTE_STORAGE_KEY, "stone");
    expect(readStoredPalette()).toBe("stone");
  });

  it("stores a chosen palette and clears the key when returning to the default", () => {
    writeStoredPalette("stone");
    expect(window.localStorage.getItem(PALETTE_STORAGE_KEY)).toBe("stone");
    expect(readStoredPalette()).toBe("stone");

    writeStoredPalette("neutral");
    expect(window.localStorage.getItem(PALETTE_STORAGE_KEY)).toBeNull();
  });

  it("applies the saved palette before first paint", () => {
    const boot = new Function(THEME_BOOT_SCRIPT);
    boot();
    expect(document.documentElement.dataset.palette).toBe("neutral");

    for (const name of PALETTE_NAMES) {
      window.localStorage.setItem(PALETTE_STORAGE_KEY, name);
      boot();
      expect(document.documentElement.dataset.palette).toBe(name);
    }

    window.localStorage.setItem(PALETTE_STORAGE_KEY, "classic");
    boot();
    expect(document.documentElement.dataset.palette).toBe("neutral");

    window.localStorage.setItem(PALETTE_STORAGE_KEY, "<script>");
    boot();
    expect(document.documentElement.dataset.palette).toBe("neutral");
  });
});
