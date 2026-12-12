import { Image } from "nsh";
import { shapes } from "./generated/lucide.ts";

const urls = new Map<IconName, string>();

function iconURL(name: IconName) {
  const existing = urls.get(name);
  if (existing) return existing;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#000" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${shapes[name]}</svg>`;
  const url = "data:image/svg+xml," + encodeURIComponent(svg);
  urls.set(name, url);
  return url;
}

export type IconName = keyof typeof shapes;
/** Enumerate only when the icon picker is used. Eager enumeration retains all
 * SVG strings in bundles that only import text and code components. */
export function iconNames(): readonly IconName[] {
  return Object.keys(shapes) as IconName[];
}

export interface IconProps {
  name: IconName;
  /** Color via text-* or tint-* tokens. Decorative by default. */
  class?: string;
  size?: number;
  accessibilityLabel?: string;
  testID?: string;
}

export function Icon(p: IconProps) {
  return (
    <Image src={iconURL(p.name)} fadeDuration={0} testID={p.testID}
      accessible={!!p.accessibilityLabel} accessibilityLabel={p.accessibilityLabel}
      accessibilityElementsHidden={!p.accessibilityLabel}
      class={"shrink-0 " + (p.class ?? "text-foreground").replace(/(^|[\s:])text-/g, "$1tint-")}
      style={{ pointerEvents: "none", width: p.size ?? 16, height: p.size ?? 16 }} />
  );
}
