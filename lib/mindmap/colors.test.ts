import { getBranchColor, getBranchLineColor, getMapPalette } from "./colors";
import { PALETTE_NAMES, type PaletteName, type ResolvedTheme } from "@/lib/theme";

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Classic predates these rules and stays as it was.
const checked = PALETTE_NAMES.filter((name): name is PaletteName => name !== "classic");
const themes: ResolvedTheme[] = ["light", "dark"];

describe.each(checked)("%s palette contrast", (palette) => {
  it.each(themes)("keeps first-level labels and connectors readable in %s", (theme) => {
    const map = getMapPalette(theme, palette);
    for (let branch = 0; branch < 7; branch += 1) {
      const fill = getBranchColor(branch, 1, theme, palette);
      expect(contrast(fill, map.firstLevelText)).toBeGreaterThanOrEqual(4.5);
      for (let depth = 1; depth <= 4; depth += 1) {
        const line = getBranchLineColor(branch, depth, theme, palette);
        expect(contrast(line, map.canvas)).toBeGreaterThanOrEqual(2.6);
      }
    }
    expect(contrast(map.rootFill, map.rootText)).toBeGreaterThanOrEqual(7);
    expect(contrast(map.topicText, map.canvas)).toBeGreaterThanOrEqual(7);
  });
});
