import { DEFAULT_PALETTE, type PaletteName, type ResolvedTheme } from "@/lib/theme";

// Seven branch families; index 0 is the first-level shade, deeper levels soften.
const LIGHT_BRANCH_SCALES = [
  ["#e35d73", "#e06f82", "#d98292", "#d094a1"],
  ["#ef8a3a", "#ee9752", "#eaa56c", "#e4b388"],
  ["#c9a21c", "#c7aa3d", "#c4b05c", "#bfb67c"],
  ["#2fa37a", "#45ab88", "#5db397", "#78bba7"],
  ["#2f8fd6", "#4a9bda", "#66a8de", "#84b6e2"],
  ["#6d6ae0", "#7d7ae3", "#8f8ce6", "#a2a0ea"],
  ["#b35fc7", "#bb72cd", "#c386d3", "#cb9bd9"],
] as const;

const DARK_BRANCH_SCALES = [
  ["#e07a8c", "#cf7484", "#bd6d7c", "#ab6674"],
  ["#e2a062", "#d1955c", "#bf8a57", "#ad7f52"],
  ["#bcc06a", "#acb062", "#9ca05a", "#8d9153"],
  ["#67bea2", "#5fae95", "#579e88", "#4f8e7b"],
  ["#6fb0d8", "#67a2c7", "#5f93b6", "#5785a5"],
  ["#9196dd", "#858ace", "#7a7ebf", "#6e73b0"],
  ["#b98ac8", "#aa7eb8", "#9b73a9", "#8c689a"],
] as const;

// Calm Blue: Metabase's chart accents. In light mode the first-level fill keeps the
// accent while lines use a darker shade, so pale yellow/cyan stay visible on the canvas.
const CALM_LIGHT_BRANCH_SCALES = [
  ["#509ee3", "#509ee3", "#579bd6", "#5f98c9"],
  ["#88bf4d", "#78a844", "#79a34f", "#7b9f5a"],
  ["#a989c5", "#a989c5", "#a389bd", "#9d89b4"],
  ["#ef8c8c", "#dc8181", "#ce8283", "#c18385"],
  ["#f9d45c", "#b39942", "#ac974d", "#a49459"],
  ["#f2a86f", "#cb8d5d", "#c08c64", "#b58c6b"],
  ["#98d9d9", "#74a5a5", "#76a1a1", "#789d9e"],
] as const;

const CALM_DARK_BRANCH_SCALES = [
  ["#509ee3", "#478ecc", "#3e7eb5", "#3770a1"],
  ["#88bf4d", "#79ab48", "#699743", "#5c863e"],
  ["#a989c5", "#967bb1", "#826e9e", "#72628e"],
  ["#ef8c8c", "#d37e7f", "#b77073", "#a06468"],
  ["#f9d45c", "#dcbd55", "#bfa74e", "#a79448"],
  ["#f2a86f", "#d69766", "#ba855d", "#a27755"],
  ["#98d9d9", "#87c2c3", "#75aaad", "#67979b"],
] as const;

// Neutral (default): Tailwind hues on zinc greys. Light fills sit at 600-700 so
// white labels pass AA; dark fills sit at 400 with near-black labels.
const NEUTRAL_LIGHT_BRANCH_SCALES = [
  ["#2563eb", "#2563eb", "#4473db", "#5d7fce"],
  ["#047857", "#059669", "#2c9979", "#4b9b86"],
  ["#7c3aed", "#7c3aed", "#8554dc", "#8d68cf"],
  ["#b45309", "#d97706", "#cb822f", "#c08a50"],
  ["#e11d48", "#e11d48", "#d13e61", "#c45874"],
  ["#0e7490", "#0891b2", "#2e95b0", "#4d98ae"],
  ["#c2410c", "#ea580c", "#d86a34", "#c97953"],
] as const;

const NEUTRAL_DARK_BRANCH_SCALES = [
  ["#60a5fa", "#5693de", "#4c80c1", "#4371a9"],
  ["#34d399", "#2fbb88", "#2aa377", "#268f69"],
  ["#a78bfa", "#947cde", "#826cc1", "#725fa9"],
  ["#fbbf24", "#dea921", "#c1941e", "#a9821c"],
  ["#fb7185", "#de6577", "#c15968", "#a94e5c"],
  ["#22d3ee", "#1fbbd3", "#1ca3b8", "#1a8fa2"],
  ["#fb923c", "#de8236", "#c17231", "#a9642c"],
] as const;

// Slate and Stone follow the Neutral rules (generated from Tailwind steps).
const SLATE_LIGHT_BRANCH_SCALES = [
  ["#4f46e5", "#4f46e5", "#605dda", "#6e70d1"],
  ["#0369a1", "#0284c7", "#278cc3", "#4492c0"],
  ["#0f766e", "#0d9488", "#2f9894", "#4a9b9e"],
  ["#b45309", "#d97706", "#c88233", "#ba8b56"],
  ["#db2777", "#db2777", "#c94687", "#bb5f94"],
  ["#4d7c0f", "#65a30d", "#71a338", "#7aa35a"],
  ["#7c3aed", "#7c3aed", "#8254e0", "#8769d5"],
] as const;

const SLATE_DARK_BRANCH_SCALES = [
  ["#a5b4fc", "#929fe1", "#7f8bc6", "#6f7ab0"],
  ["#38bdf8", "#32a7dd", "#2c92c3", "#2780ad"],
  ["#2dd4bf", "#28bcab", "#23a398", "#1f8f87"],
  ["#fbbf24", "#dda923", "#c09322", "#a78121"],
  ["#f472b6", "#d765a3", "#bb5991", "#a34e81"],
  ["#a3e635", "#90cb32", "#7db12f", "#6d9b2c"],
  ["#a78bfa", "#947bdf", "#806cc4", "#705fae"],
] as const;

const STONE_LIGHT_BRANCH_SCALES = [
  ["#0f766e", "#0d9488", "#34988e", "#539a92"],
  ["#b45309", "#d97706", "#cd822c", "#c38a4a"],
  ["#e11d48", "#e11d48", "#d33e5e", "#c7596f"],
  ["#15803d", "#16a34a", "#3ba35f", "#58a370"],
  ["#0369a1", "#0284c7", "#2c8cbd", "#4d92b5"],
  ["#9333ea", "#9333ea", "#984fd7", "#9c65c8"],
  ["#c2410c", "#ea580c", "#da6b31", "#cc794e"],
] as const;

const STONE_DARK_BRANCH_SCALES = [
  ["#2dd4bf", "#29bcaa", "#26a494", "#239082"],
  ["#fbbf24", "#dfaa21", "#c2941e", "#ab821c"],
  ["#fb7185", "#df6576", "#c25968", "#ab4f5c"],
  ["#4ade80", "#43c572", "#3cac64", "#369759"],
  ["#38bdf8", "#33a8dc", "#2e93bf", "#2a81a8"],
  ["#c084fc", "#ab76df", "#9667c2", "#845caa"],
  ["#fb923c", "#df8236", "#c27230", "#ab652c"],
] as const;

type BranchScales = readonly (readonly string[])[];

const BRANCH_SCALES: Record<PaletteName, Record<ResolvedTheme, BranchScales>> = {
  classic: { light: LIGHT_BRANCH_SCALES, dark: DARK_BRANCH_SCALES },
  calm: { light: CALM_LIGHT_BRANCH_SCALES, dark: CALM_DARK_BRANCH_SCALES },
  neutral: { light: NEUTRAL_LIGHT_BRANCH_SCALES, dark: NEUTRAL_DARK_BRANCH_SCALES },
  slate: { light: SLATE_LIGHT_BRANCH_SCALES, dark: SLATE_DARK_BRANCH_SCALES },
  stone: { light: STONE_LIGHT_BRANCH_SCALES, dark: STONE_DARK_BRANCH_SCALES },
};

export interface MapPalette {
  canvas: string;
  rootFill: string;
  rootStroke: string;
  rootText: string;
  firstLevelText: string;
  topicText: string;
  boldText: string;
  linkText: string;
  badgeFill: string;
  badgeText: string;
  rootBranch: string;
}

export const MAP_PALETTES: Record<ResolvedTheme, MapPalette> = {
  light: {
    canvas: "#f6f7fb",
    rootFill: "#1f2535",
    rootStroke: "#1f2535",
    rootText: "#ffffff",
    firstLevelText: "#ffffff",
    topicText: "#262b38",
    boldText: "#111521",
    linkText: "#5b5ed6",
    badgeFill: "#ffffff",
    badgeText: "#3b4256",
    rootBranch: "#8a90a6",
  },
  dark: {
    canvas: "#15171e",
    rootFill: "#e6e7ef",
    rootStroke: "#e6e7ef",
    rootText: "#171922",
    firstLevelText: "#14151c",
    topicText: "#dedee6",
    boldText: "#f6f6fa",
    linkText: "#aeb0e6",
    badgeFill: "#22242e",
    badgeText: "#dcdde6",
    rootBranch: "#8f93a8",
  },
};

const CALM_MAP_PALETTES: Record<ResolvedTheme, MapPalette> = {
  light: {
    canvas: "#f9fbfc",
    rootFill: "#303d46",
    rootStroke: "#303d46",
    rootText: "#ffffff",
    firstLevelText: "#1c2a35",
    topicText: "#303d46",
    boldText: "#182630",
    linkText: "#1871bf",
    badgeFill: "#ffffff",
    badgeText: "#48545b",
    rootBranch: "#939a9f",
  },
  dark: {
    canvas: "#0a1a25",
    rootFill: "#f2f2f3",
    rootStroke: "#f2f2f3",
    rootText: "#0c1c27",
    firstLevelText: "#0b1620",
    topicText: "#dfe3e6",
    boldText: "#ffffff",
    linkText: "#8cc0ed",
    badgeFill: "#182630",
    badgeText: "#dfe3e6",
    rootBranch: "#81898d",
  },
};

const NEUTRAL_MAP_PALETTES: Record<ResolvedTheme, MapPalette> = {
  light: {
    canvas: "#fafafa",
    rootFill: "#18181b",
    rootStroke: "#18181b",
    rootText: "#ffffff",
    firstLevelText: "#ffffff",
    topicText: "#27272a",
    boldText: "#09090b",
    linkText: "#2563eb",
    badgeFill: "#ffffff",
    badgeText: "#3f3f46",
    rootBranch: "#a1a1aa",
  },
  dark: {
    canvas: "#0b0b0d",
    rootFill: "#f4f4f5",
    rootStroke: "#f4f4f5",
    rootText: "#09090b",
    firstLevelText: "#09090b",
    topicText: "#e4e4e7",
    boldText: "#ffffff",
    linkText: "#93c5fd",
    badgeFill: "#18181b",
    badgeText: "#e4e4e7",
    rootBranch: "#71717a",
  },
};

const SLATE_MAP_PALETTES: Record<ResolvedTheme, MapPalette> = {
  light: {
    canvas: "#f8fafc",
    rootFill: "#0f172a",
    rootStroke: "#0f172a",
    rootText: "#ffffff",
    firstLevelText: "#ffffff",
    topicText: "#1e293b",
    boldText: "#020617",
    linkText: "#4f46e5",
    badgeFill: "#ffffff",
    badgeText: "#334155",
    rootBranch: "#94a3b8",
  },
  dark: {
    canvas: "#05091b",
    rootFill: "#f1f5f9",
    rootStroke: "#f1f5f9",
    rootText: "#020617",
    firstLevelText: "#020617",
    topicText: "#e2e8f0",
    boldText: "#ffffff",
    linkText: "#a5b4fc",
    badgeFill: "#0f172a",
    badgeText: "#e2e8f0",
    rootBranch: "#64748b",
  },
};

const STONE_MAP_PALETTES: Record<ResolvedTheme, MapPalette> = {
  light: {
    canvas: "#fafaf9",
    rootFill: "#1c1917",
    rootStroke: "#1c1917",
    rootText: "#ffffff",
    firstLevelText: "#ffffff",
    topicText: "#292524",
    boldText: "#0c0a09",
    linkText: "#0f766e",
    badgeFill: "#ffffff",
    badgeText: "#44403c",
    rootBranch: "#a8a29e",
  },
  dark: {
    canvas: "#0f0d0c",
    rootFill: "#f5f5f4",
    rootStroke: "#f5f5f4",
    rootText: "#0c0a09",
    firstLevelText: "#0c0a09",
    topicText: "#e7e5e4",
    boldText: "#ffffff",
    linkText: "#5eead4",
    badgeFill: "#1c1917",
    badgeText: "#e7e5e4",
    rootBranch: "#78716c",
  },
};

export function getMapPalette(
  theme: ResolvedTheme = "light",
  palette: PaletteName = DEFAULT_PALETTE
): MapPalette {
  if (palette === "neutral") return NEUTRAL_MAP_PALETTES[theme];
  if (palette === "slate") return SLATE_MAP_PALETTES[theme];
  if (palette === "stone") return STONE_MAP_PALETTES[theme];
  return palette === "calm" ? CALM_MAP_PALETTES[theme] : MAP_PALETTES[theme];
}

export const ROOT_BRANCH_COLOR = MAP_PALETTES.light.rootBranch;

/** Fill for a filled topic and underline colour for deeper ones. */
export function getBranchColor(
  branchIndex: number | null,
  depth: number,
  theme: ResolvedTheme = "light",
  palette: PaletteName = DEFAULT_PALETTE
): string {
  if (branchIndex === null || depth < 1) {
    return getMapPalette(theme, palette).rootBranch;
  }

  const scales = BRANCH_SCALES[palette][theme];
  const scale = scales[branchIndex % scales.length];
  const shadeIndex = Math.min(depth - 1, scale.length - 1);
  return scale[shadeIndex];
}

/** Connector colour; Calm light draws first-level lines in the darker shade. */
export function getBranchLineColor(
  branchIndex: number | null,
  depth: number,
  theme: ResolvedTheme = "light",
  palette: PaletteName = DEFAULT_PALETTE
): string {
  const lineDepth = palette === "calm" && theme === "light" && depth === 1 ? 2 : depth;
  return getBranchColor(branchIndex, lineDepth, theme, palette);
}

export function getBranchStrokeWidth(depth: number): number {
  if (depth <= 1) return 3;
  if (depth === 2) return 2;
  return 1.5;
}

/** First-level topics are filled pills, so the connector meets them mid-height. */
export function isFilledTopic(depth: number): boolean {
  return depth <= 1;
}
