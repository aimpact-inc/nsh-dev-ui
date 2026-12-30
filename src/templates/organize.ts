import type { BoardFrame, StickyNote, Stroke } from "../board.tsx";
import type { Point } from "nsh";

export const topicTitles = {quality: "Quality", people: "People", scope: "Scope", delivery: "Delivery", other: "Other ideas"};

const topics = [
  {id: "quality", match: /test|build|check|coverage|quality|测试|測試|检查|檢查|覆盖/iu},
  {id: "people", match: /owner|human|reviewer|team|assign|people|负责人|負責人|人工|团队|團隊/iu},
  {id: "scope", match: /patch|change|diff|scope|file|edit|范围|範圍|改动|变更|變更|文件/iu},
  {id: "delivery", match: /publish|reply|deliver|release|message|notify|ship|发布|發佈|回覆|回复|通知/iu},
  {id: "other", match: /.*/u},
] as const;

// Local deterministic suggestions. This never sends board contents to a model.
export function organize(notes: readonly StickyNote[], compact: boolean, titles = topicTitles) {
  const buckets = new Map<string, StickyNote[]>();
  for (const note of notes) {
    const key = topics.find(t => t.match.test(note.title))!.id;
    const existing = buckets.get(key) ?? [];
    existing.push(note);
    buckets.set(key, existing);
  }
  const frames: BoardFrame[] = [];
  const positions = new Map<string, Point>();
  const columns = Math.min(buckets.size, compact ? 2 : 4);
  const heights = Array<number>(columns).fill(0);
  const order = compact ? topics : [...topics].sort((a, b) => {
    // The original scope → owners → delivery links read left to right.
    const rank = (id: string) => ["scope", "people", "quality", "delivery", "other"].indexOf(id);
    return rank(a.id) - rank(b.id);
  });
  for (const {id} of order) {
    const members = buckets.get(id);
    if (!members) continue;
    const y = Math.min(...heights);
    const column = heights.indexOf(y);
    const x = column * 216;
    const height = members.length * 156 + 46;
    heights[column] = y + height + 24;
    frames.push({id, title: titles[id] + " · " + members.length, x, y, width: 188, height});
    members.forEach((note, i) => positions.set(note.id, {x: x + 16, y: y + 46 + i * 156}));
  }
  return {frames, nodes: notes.map(note => ({...note, ...positions.get(note.id)!}))};
}

// Snap rough closed rectangles and near-straight pen strokes, leaving freehand writing intact.
export function tidyStroke(stroke: Stroke): Stroke {
  const {points} = stroke;
  if (points.length < 3) return stroke;
  const start = points[0]!, end = points[points.length - 1]!;
  const dx = end.x - start.x, dy = end.y - start.y;
  const distance = Math.hypot(dx, dy);
  if (distance > 32 && points.every(p => {
    const t = ((p.x - start.x) * dx + (p.y - start.y) * dy) / (distance * distance);
    return t >= -0.05 && t <= 1.05 && Math.hypot(p.x - start.x - dx * t, p.y - start.y - dy * t) <= 5;
  })) return {...stroke, points: [start, end]};
  if (distance > 20) return stroke;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const {x, y} of points) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  }
  if (x1 - x0 < 35 || y1 - y0 < 35) return stroke;
  const corners = [{x: x0, y: y0}, {x: x1, y: y0}, {x: x1, y: y1}, {x: x0, y: y1}];
  if (corners.every(c => points.some(p => Math.hypot(c.x - p.x, c.y - p.y) < 14))
    && points.every(p => Math.min(p.x - x0, x1 - p.x, p.y - y0, y1 - p.y) < 9)) {
    return {...stroke, points: [...corners, corners[0]!]};
  }
  const rx = (x1 - x0) / 2, ry = (y1 - y0) / 2;
  const angles = new Set<number>();
  const round = points.every(p => {
    const x = (p.x - x0 - rx) / rx, y = (p.y - y0 - ry) / ry;
    angles.add(Math.floor((Math.atan2(y, x) + Math.PI) * 4 / Math.PI));
    return Math.abs(Math.hypot(x, y) - 1) < 0.18;
  });
  if (!round || angles.size < 8) return stroke;
  return {...stroke, points: Array.from({length: 65}, (_, i) => ({
    x: x0 + rx + rx * Math.cos(i * Math.PI / 32), y: y0 + ry + ry * Math.sin(i * Math.PI / 32),
  }))};
}
