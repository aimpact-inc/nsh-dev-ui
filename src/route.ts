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

/** The dash of a line that is not solid: the length drawn and the length left out. */
const DASH: readonly [number, number] = [6, 4];
/** How much of a line stays out on each side of a line that crosses over it. */
const GAP = 4;
/** A gap this near to the end of a line would cut its arrow. */
const END = 14;

/**
 * The dash pattern of each route, for `setLineDash` or `stroke-dasharray`. Where two routes cross, the earlier one has a
 * gap, so a crossing does not look like a junction. A solid route that nothing crosses has an empty pattern.
 */
export function routeDashes(routes: readonly { readonly points: readonly Point[]; readonly dashed?: boolean }[]): number[][] {
  const lines = routes.map(({ points }) => measured(routeGeometry(points, 4)));
  return routes.map(({ dashed }, index) => {
    const own = lines[index]!;
    const cuts = lines.slice(index + 1).flatMap(over => crossings(own, over))
      .filter(at => at > END && at < own.length - END).sort((a, b) => a - b);
    if (cuts.length === 0) return dashed ? [...DASH] : [];
    // The parts of the line between the gaps, then the dashes inside those parts.
    const parts: [number, number][] = [[0, own.length]];
    for (const at of cuts) {
      const last = parts[parts.length - 1]!;
      last[1] = Math.max(last[0], Math.min(last[1], at - GAP));
      parts.push([at + GAP, own.length]);
    }
    const step = DASH[0] + DASH[1];
    const drawn = !dashed ? parts : parts.flatMap(([from, to]) => {
      const inside: [number, number][] = [];
      for (let start = Math.floor(from / step) * step; start < to; start += step) {
        inside.push([Math.max(from, start), Math.min(to, start + DASH[0])]);
      }
      return inside;
    });
    const pattern: number[] = [];
    let end = 0;
    for (const [from, to] of drawn) {
      if (to <= from) continue;
      // A pattern starts with a drawn length, so the gap goes after the one before.
      if (pattern.length > 0) pattern.push(from - end);
      else if (from > 0) pattern.push(0, from);
      pattern.push(to - from);
      end = to;
    }
    // The pattern does not start again on the line.
    pattern.push(own.length);
    return pattern;
  });
}

interface Line { readonly points: readonly Point[]; readonly from: readonly number[]; readonly length: number; readonly box: Box }
interface Box { readonly minX: number; readonly minY: number; readonly maxX: number; readonly maxY: number }

const boxOf = (points: readonly Point[]): Box => ({
  minX: Math.min(...points.map(p => p.x)), minY: Math.min(...points.map(p => p.y)),
  maxX: Math.max(...points.map(p => p.x)), maxY: Math.max(...points.map(p => p.y)),
});
const apart = (a: Box, b: Box) => a.maxX < b.minX || b.maxX < a.minX || a.maxY < b.minY || b.maxY < a.minY;

/** A polyline with the length at which each of its points is. */
function measured(points: readonly Point[]): Line {
  let length = 0;
  const from = points.map((point, index) => {
    const before = points[index - 1];
    return before ? (length += Math.hypot(point.x - before.x, point.y - before.y)) : 0;
  });
  return { points, from, length, box: boxOf(points) };
}

/** The lengths along `line` at which `over` crosses it. */
function crossings(line: Line, over: Line): number[] {
  if (line.points.length < 2 || over.points.length < 2 || apart(line.box, over.box)) return [];
  const found: number[] = [];
  for (let i = 1; i < line.points.length; i++) {
    const a = line.points[i - 1]!, b = line.points[i]!;
    if (apart(boxOf([a, b]), over.box)) continue;
    const dx = b.x - a.x, dy = b.y - a.y;
    for (let j = 1; j < over.points.length; j++) {
      const c = over.points[j - 1]!, d = over.points[j]!;
      const ex = d.x - c.x, ey = d.y - c.y;
      const cross = dx * ey - dy * ex;
      if (cross === 0) continue;
      const t = ((c.x - a.x) * ey - (c.y - a.y) * ex) / cross;
      const u = ((c.x - a.x) * dy - (c.y - a.y) * dx) / cross;
      // The end of one piece is the start of the next, and counts once.
      if (t >= 0 && t < 1 && u >= 0 && u < 1) found.push(line.from[i - 1]! + t * (line.from[i]! - line.from[i - 1]!));
    }
  }
  return found;
}
