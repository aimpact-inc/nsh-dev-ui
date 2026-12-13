import { boardTokens, devTheme, type DesignTokens } from "dev-ui/themes";

// App-owned tokens. A new brand needs no changes in either template.
export const tide = {
  theme: {
    "font-sans": "system-ui", "font-mono": "monospace", "tracking-body": 0, radius: "10px",
    "note-lemon": "#f6e3b6", "note-lilac": "#dcdaf9", "note-mint": "#a9e4d9", "note-sky": "#bfe1ef",
    "note-foreground": "#102e3c", "note-muted-foreground": "#354953",
    "chart-1": "var(--primary)",
  },
  light: {
    background: "#f3f7fa", foreground: "#102f43", primary: "#00667b", "primary-foreground": "#ffffff",
    muted: "#e3eff4", "muted-foreground": "#425d6c", border: "#c7dbe2",
    "board-grid": "#a9cbd6", "board-connector": "#7097a7", "chart-2": "#a64925",
  },
  dark: {
    background: "#071c29", foreground: "#e1f2fa", primary: "#71d9e8", "primary-foreground": "#082330",
    muted: "#173342", "muted-foreground": "#aec8d6", card: "#0e2837", border: "#315363",
    "board-grid": "#346174", "board-connector": "#58899c", "chart-2": "#f8ac89",
  },
} satisfies DesignTokens;

export const choices = [
  { id: "soft", label: "Soft", icon: "layers", theme: devTheme("soft", boardTokens) },
  { id: "blueprint", label: "Blueprint", icon: "grid-2x2", theme: devTheme("blueprint", boardTokens) },
  { id: "studio", label: "Studio", icon: "frame", theme: devTheme("studio", boardTokens) },
  { id: "tide", label: "Tide", icon: "paintbrush", theme: devTheme("soft", boardTokens, tide) },
] as const;
