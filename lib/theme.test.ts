import {
  DEFAULT_PALETTE,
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

  it("defaults to Calm Blue and ignores unknown values", () => {
    expect(DEFAULT_PALETTE).toBe("calm");
    expect(readStoredPalette()).toBe("calm");
    window.localStorage.setItem(PALETTE_STORAGE_KEY, "neon");
    expect(readStoredPalette()).toBe("calm");
  });

  it("stores Classic and clears the key when returning to the default", () => {
    writeStoredPalette("classic");
    expect(window.localStorage.getItem(PALETTE_STORAGE_KEY)).toBe("classic");
    expect(readStoredPalette()).toBe("classic");

    writeStoredPalette("calm");
    expect(window.localStorage.getItem(PALETTE_STORAGE_KEY)).toBeNull();
  });

  it("applies the saved palette before first paint", () => {
    const boot = new Function(THEME_BOOT_SCRIPT);
    boot();
    expect(document.documentElement.dataset.palette).toBe("calm");

    window.localStorage.setItem(PALETTE_STORAGE_KEY, "classic");
    boot();
    expect(document.documentElement.dataset.palette).toBe("classic");

    window.localStorage.setItem(PALETTE_STORAGE_KEY, "<script>");
    boot();
    expect(document.documentElement.dataset.palette).toBe("calm");
  });
});
