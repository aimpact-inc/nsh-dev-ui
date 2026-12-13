import { colorScheme, token } from "nsh";
import { colorToken, type DesignTokens } from "nsh-design/themes";

const frameOpacity = { light: 0.055, dark: 0.086 };
const frameFill = (amount: number) => `color-mix(in srgb, var(--primary) ${amount * 100}%, transparent)`;

// These roles belong to the drawing tools. A host can override just the names
// it uses in its own NSH theme, with or without a Design preset.
export const boardTokens = {
  theme: {
    "note-lemon": "#fff0a8", "note-lilac": "#e2d6ff", "note-mint": "#bdeed9", "note-sky": "#c8e5ff",
    "note-foreground": "#0f172a", "note-muted-foreground": "#334155",
  },
  light: { "board-connector": "#9ea7bb", "board-frame": frameFill(frameOpacity.light) },
  dark: { "board-connector": "#737c94", "board-frame": frameFill(frameOpacity.dark) },
} as const satisfies DesignTokens;

export function noteColor(name: keyof typeof boardTokens.theme) {
  return colorToken(name, boardTokens.theme[name]);
}

export function connectorColor() {
  return colorToken("board-connector", boardTokens[colorScheme()]["board-connector"]);
}

export function framePaint() {
  const fill = colorToken("board-frame", "");
  return fill ? { color: fill, alpha: 1 } : { color: token("primary"), alpha: frameOpacity[colorScheme()] };
}

const shades = { blue: "#3b82f6", violet: "#8b5cf6", amber: "#f59e0b" };
export function bannerSurface(shade: keyof typeof shades) {
  const color = colorToken("banner-" + shade, shades[shade]);
  return `border-[${color}] bg-[${color}]/10`;
}

export function sheetBackdrop() {
  const scrim = colorToken("scrim", "");
  return scrim ? `bg-[${scrim}]` : "bg-black/30";
}

const series = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"] as const;
export function palette(index: number) {
  return token(series[Math.max(0, index) % series.length]!);
}
