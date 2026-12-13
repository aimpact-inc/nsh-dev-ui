import type { Theme } from "nsh";
import { devFonts } from "./typography.tsx";

export type DevStyle = "soft" | "blueprint" | "studio";

const light = {
  background: "#f7f7f7", foreground: "#1f1f1f", card: "#ffffff",
  border: "#e0e0e0", muted: "#f0f0f0", "muted-foreground": "#5c5c5c",
  primary: "#3b74d4", "primary-foreground": "#ffffff",
  success: "#11765c", warning: "#935309", destructive: "#be3545",
};
const dark = {
  background: "#141414", foreground: "#f2f2f2", card: "#1e1e1e",
  border: "#3a3a3a", muted: "#2b2b2b", "muted-foreground": "#b8b8b8",
  primary: "#7eabf0", "primary-foreground": "#0c1a30",
  success: "#65dabb", warning: "#ffc46d", destructive: "#ff8895",
};

const styles = {
  soft: {radius: 12, light: {}, dark: {}},
  blueprint: {
    radius: 5,
    light: {
      background: "#f0f6ff", foreground: "#142e50", border: "#c8d8ef", muted: "#e7f0fc",
      "muted-foreground": "#435e7e", primary: "#155bd7",
    },
    dark: {
      background: "#0c1729", foreground: "#eff6ff", card: "#122239", border: "#314561",
      muted: "#1b304d", "muted-foreground": "#a4bedf", primary: "#80b8ff", "primary-foreground": "#07182b",
    },
  },
  studio: {
    radius: 16,
    light: {
      background: "#f5f4f0", foreground: "#242520", border: "#dfded6", muted: "#eeede8",
      "muted-foreground": "#62625b", primary: "#262824", success: "#0d7553",
    },
    dark: {
      background: "#161714", foreground: "#faf9f5", card: "#20211e", border: "#3a3c35",
      muted: "#2d2e2a", "muted-foreground": "#bebfb6", primary: "#f5f5eb", "primary-foreground": "#20221d",
    },
  },
};

/** Pass this to NSH setTheme in the host. Importing dev-ui never sets a global theme. */
export function devTheme(style: DevStyle): Theme {
  const preset = styles[style];
  const base = {
    ring: "var(--primary)", popover: "var(--card)", "popover-foreground": "var(--foreground)",
    "card-foreground": "var(--foreground)", "chart-1": "var(--primary)",
  };
  return {cssVars: {
    theme: {"font-sans": devFonts.sans, "font-mono": devFonts.mono, radius: preset.radius + "px"},
    light: {...base, ...light, ...preset.light},
    dark: {...base, ...dark, ...preset.dark},
  }};
}
