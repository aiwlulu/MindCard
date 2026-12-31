"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
} from "react";
import {
  applyPalette,
  applyTheme,
  DEFAULT_PALETTE,
  readStoredPalette,
  readStoredTheme,
  resolveTheme,
  writeStoredPalette,
  writeStoredTheme,
  type PaletteName,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/theme";

interface ThemeContextValue {
  preference: ThemePreference;
  theme: ResolvedTheme;
  setPreference: (preference: ThemePreference) => void;
  palette: PaletteName;
  setPalette: (palette: PaletteName) => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
  preference: "system",
  theme: "light",
  setPreference: () => {},
  palette: DEFAULT_PALETTE,
  setPalette: () => {},
});

// A tiny external store keeps React in sync with localStorage and the OS theme
// without setting state inside effects; the server snapshot is always light.
const listeners = new Set<() => void>();
const SERVER_SNAPSHOT = `system|light|${DEFAULT_PALETTE}`;

function emit() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const media =
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === null ||
      event.key.startsWith("mindcard:theme") ||
      event.key.startsWith("mindcard:palette")
    ) {
      emit();
    }
  };
  media?.addEventListener?.("change", emit);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    media?.removeEventListener?.("change", emit);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): string {
  const preference = readStoredTheme();
  return `${preference}|${resolveTheme(preference)}|${readStoredPalette()}`;
}

function getServerSnapshot(): string {
  return SERVER_SNAPSHOT;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [preference, theme, palette] = snapshot.split("|") as [
    ThemePreference,
    ResolvedTheme,
    PaletteName,
  ];

  const setPreference = useCallback((next: ThemePreference) => {
    writeStoredTheme(next);
    applyTheme(resolveTheme(next));
    emit();
  }, []);

  const setPalette = useCallback((next: PaletteName) => {
    writeStoredPalette(next);
    applyPalette(next);
    emit();
  }, []);

  // Keep the document attribute aligned when the OS theme flips under "system".
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  // Another tab can change the palette; mirror it onto this document.
  useEffect(() => {
    applyPalette(palette);
  }, [palette]);

  const value = useMemo(
    () => ({ preference, theme, setPreference, palette, setPalette }),
    [preference, theme, setPreference, palette, setPalette]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
