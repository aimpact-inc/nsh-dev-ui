import { registerFont, Text as NativeText, type TextProps } from "nsh";
import { Input as NativeInput, type InputProps } from "nsh/base";
import { Inter, JetBrainsMono } from "./generated/fonts.ts";

let loading: Promise<string[]> | undefined;
function register(data: string) {
  const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
  return registerFont(bytes).then(font => font.family);
}

/** Optional warm-up for apps that want to wait for both local faces. */
export function loadDevFonts() {
  return loading ??= Promise.all([register(Inter), register(JetBrainsMono)]);
}

export function ensureFonts() {
  if (!loading) loadDevFonts().catch(e => console.warn("dev-ui uses the system font", e));
}

// Keep typography local to this package. The host retains its global theme.
const cjk = "'PingFang SC', 'PingFang TC', 'Microsoft YaHei UI', 'Noto Sans CJK SC', 'Noto Sans CJK TC'";
export const devFonts = {
  sans: `Inter, ${cjk}, system-ui, sans-serif`,
  mono: `'JetBrains Mono', ui-monospace, Menlo, Consolas, ${cjk}, monospace`,
};

const prose = { fontFamily: devFonts.sans, fontSmoothing: "antialiased", letterSpacing: -0.12 } as const;
const code = { fontFamily: devFonts.mono } as const;

export function Text(p: TextProps) {
  ensureFonts();
  return <NativeText {...p} style={[/\bfont-mono\b/.test(p.class ?? "") ? code : prose, p.style]}>{p.children}</NativeText>;
}

export function Input(p: InputProps) {
  ensureFonts();
  return <NativeInput {...p} style={[prose, p.style]} />;
}
