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

type BranchScales = readonly (readonly string[])[];

const BRANCH_SCALES: Record<PaletteName, Record<ResolvedTheme, BranchScales>> = {
  classic: { light: LIGHT_BRANCH_SCALES, dark: DARK_BRANCH_SCALES },
  calm: { light: CALM_LIGHT_BRANCH_SCALES, dark: CALM_DARK_BRANCH_SCALES },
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

export function getMapPalette(
  theme: ResolvedTheme = "light",
  palette: PaletteName = DEFAULT_PALETTE
): MapPalette {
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
