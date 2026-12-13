import { Canvas, token } from "nsh";
import { colorToken } from "nsh-design/themes";

function fraction(n: number) {
  return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
}

/** Normalized interval with a diagonal fill. Markers may fall outside the interval. */
export function RangeTrack(p: {
  start: number; end: number; stripedFrom: number; stripedTo: number;
  marker?: number; warning?: boolean; height?: number;
}) {
  return (
    <Canvas class="overflow-hidden rounded-md bg-muted" style={{height: p.height ?? 10}} draw={(cx, size) => {
      const x = (r: number) => fraction(r) * size.width;
      const accent = p.warning ? colorToken("warning", token("chart-3")) : token("primary");
      const left = x(p.start), right = x(p.end);
      const a = Math.max(left, x(p.stripedFrom)), b = Math.min(right, x(p.stripedTo));
      cx.fillStyle = accent;
      cx.globalAlpha = 0.2;
      cx.fillRect(left, 0, Math.max(0, right - left), size.height);
      cx.globalAlpha = 1;
      cx.fillRect(left, 0, Math.max(0, Math.min(a, right) - left), size.height);
      if (a < b) {
        cx.strokeStyle = accent;
        cx.lineWidth = 1.5;
        cx.beginPath();
        for (let i = a - size.height; i < b; i += 5) {
          const start = Math.max(a, i);
          const end = Math.min(b, i + size.height);
          cx.moveTo(start, size.height - start + i);
          cx.lineTo(end, size.height - end + i);
        }
        cx.stroke();
      }
      if (p.marker !== undefined) {
        cx.fillStyle = token("foreground");
        cx.fillRect(Math.min(size.width - 2, x(p.marker)), 0, 2, size.height);
      }
    }} />
  );
}
