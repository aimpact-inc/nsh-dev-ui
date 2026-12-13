import type { Point } from "nsh";

const middle = (a: Point, b: Point): Point => ({
  x: Math.round((a.x + b.x) * 50) / 100, y: Math.round((a.y + b.y) * 50) / 100,
});
const at = (p: Point) => `${p.x} ${p.y}`;

/**
 * SVG path data of a route: straight ends and a curve at each inner point.
 * The canvas draws this string, so an SVG export can match the screen.
 */
export function routePath(points: readonly Point[]): string {
  const first = points[0], last = points[points.length - 1];
  if (!first || !last || points.length < 2) return "";
  if (points.length === 2) return `M${at(first)} L${at(last)}`;
  const parts = [`M${at(first)}`, `L${at(middle(first, points[1]!))}`];
  for (let i = 1; i < points.length - 1; i++) {
    parts.push(`Q${at(points[i]!)} ${at(middle(points[i]!, points[i + 1]!))}`);
  }
  parts.push(`L${at(last)}`);
  return parts.join(" ");
}

/** The same line as a polyline, with `steps` points on each curve. */
export function routeGeometry(points: readonly Point[], steps = 16): Point[] {
  const first = points[0], last = points[points.length - 1];
  if (!first || !last || points.length < 3) return [...points];
  const line = [first, middle(first, points[1]!)];
  for (let i = 1; i < points.length - 1; i++) {
    const a = middle(points[i - 1]!, points[i]!), c = points[i]!, b = middle(c, points[i + 1]!);
    for (let step = 1; step <= steps; step++) {
      const t = step / steps, u = 1 - t;
      line.push({
        x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
        y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
      });
    }
  }
  line.push(last);
  return line;
}

/** Distance from `point` to the nearest part of a polyline. */
export function distanceTo(line: readonly Point[], point: Point): number {
  let nearest = Infinity;
  line.forEach((b, index) => {
    const a = line[index - 1] ?? b;
    const dx = b.x - a.x, dy = b.y - a.y;
    const length2 = dx * dx + dy * dy;
    const t = length2 === 0 ? 0 : Math.min(1, Math.max(0, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length2));
    nearest = Math.min(nearest, Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy));
  });
  return nearest;
}
