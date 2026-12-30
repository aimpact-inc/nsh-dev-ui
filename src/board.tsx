import { Text } from "nsh-design/typography";
import { colorToken } from "nsh-design/themes";
import { connectorColor, framePaint, noteColor } from "./palette.ts";
import { cleanup, computed, effect, untracked, Canvas, token, createAnimatedValue, signal, View, type Point, type GestureResponderEvent } from "nsh";
import { ZoomBar } from "./tools.tsx";
import { Icon, type IconName } from "nsh-design/icons";
import { runStyles, type RunState } from "./activity.tsx";
import { Path2D, type CanvasRenderingContext2D, type JSX } from "nsh";
import { distanceTo, routeDashes, routeGeometry, routePath } from "./route.ts";

export interface BoardNode extends Point {
  id: string;
  title: string;
  caption: string;
  /** Override the spoken label when the visual caption is abbreviated. */
  accessibilityLabel?: string;
}
export interface WorkflowNode extends BoardNode {
  state: RunState;
  icon?: IconName;
  compact?: boolean;
}
export interface StickyNote extends BoardNode {
  shape?: "note" | "ellipse" | "label";
  color: "lemon" | "lilac" | "mint" | "sky";
  comments?: number;
  resolved?: boolean;
}
/** A box that the host sizes and draws. Later nodes sit on top, so list a group before its members. */
export interface DiagramNode extends Point {
  id: string;
  width: number;
  height: number;
  /** The spoken label. */
  title: string;
  caption?: string;
  accessibilityLabel?: string;
  /** False for groups and annotations. Presses go to the edges and the surface below. */
  selectable?: boolean;
}
export interface EdgeLabel extends Point {
  text: string;
  width: number;
  height: number;
}
export interface Connection {
  from: string;
  to: string;
  /** Names the edge for `onSelectEdge`. */
  id?: string;
  /** World points from a layout engine, drawn by `routePath`. They stay put while a node is dragged. */
  points?: readonly Point[];
  width?: number;
  dashed?: boolean;
  tone?: "success" | "warning" | "destructive";
  /** The default draws one arrow at `to`. */
  arrows?: "end" | "start" | "both" | "none";
  label?: EdgeLabel;
  dimmed?: boolean;
  /** Auto routes overlapping columns vertically. */
  axis?: "horizontal" | "vertical";
  active?: boolean;
}
export interface BoardViewport extends Point {
  zoom: number;
}

export interface BoardControls {
  panBy: (delta: Point) => void;
  zoomTo: (zoom: number) => void;
  fit: () => void;
}
export interface BoardPin extends Point { id: string; label: string }

export interface BoardProps<T extends BoardNode | DiagramNode> {
  nodes: readonly T[];
  edges: readonly Connection[];
  selected?: string;
  onSelect: (id: string, extend?: boolean) => void;
  selection?: readonly string[];
  onEdit?: (id: string) => void;
  /** Omitting onMove keeps nodes fixed while the viewport remains interactive. */
  onMove?: (id: string, position: Point) => void;
  testID: string;
  /** A new string fits the scene. A viewport restores a previous framing. */
  fitKey?: string | BoardViewport;
  onViewportChange?: (viewport: BoardViewport) => void;
  controls?: (api: BoardControls | null) => void;
  /** Let the surface receive pointer events over nodes, e.g. while panning. */
  surfaceOnly?: boolean;
  onSurfacePress?: (position: Point) => void;
  /** Receives the `id` of a pressed edge. Without it, or for an edge with no `id`, the surface gets the press. */
  onSelectEdge?: (id: string) => void;
  /** What an unmodified wheel does. With "pan", hold Control or the platform key to zoom. */
  wheel?: "zoom" | "pan";
  /** Open at this zoom from the top left when the whole scene would be smaller. Fit still shows everything. */
  readableZoom?: number;
  pins?: readonly BoardPin[];
  onPin?: (id: string) => void;
  labels: { zoomIn: string; zoomOut: string; fit: string };
}

type Item = WorkflowNode | StickyNote | DiagramNode;
const widthOf = (item: Item) => "width" in item ? item.width : "color" in item ? 156 : item.compact ? 168 : 188;
const heightOf = (item: Item) => "height" in item ? item.height : "color" in item ? 138 : item.compact ? 66 : 78;
const selectable = (item: Item) => !("selectable" in item && item.selectable === false);
const motion = () => ({ x: createAnimatedValue(0), y: createAnimatedValue(0) });

export function Workflow(props: BoardProps<WorkflowNode>) {
  return <Board {...props} />;
}
export interface DiagramProps<T extends DiagramNode> extends BoardProps<T> {
  /** Fills the node's box. The board owns its position, scale, press and focus ring. */
  renderNode: (node: () => T, state: { selected: () => boolean }) => JSX.Element;
}
/** A graph that the host has already laid out: boxes of any size, routed edges and labels. */
export function Diagram<T extends DiagramNode>(props: DiagramProps<T>) {
  // Board passes back only nodes from `nodes`, so each one is a T.
  return <Board {...props as unknown as BoardProps<Item> & Drawing & Custom} />;
}
interface Custom {
  renderNode?: (node: () => DiagramNode, state: { selected: () => boolean }) => JSX.Element;
}
export interface Stroke {
  id: string;
  points: readonly Point[];
}
export interface BoardCursor extends Point { id: string; name: string }
export interface BoardFrame extends Point {
  id: string; title: string; width: number; height: number;
}
interface Drawing {
  frames?: readonly BoardFrame[];
  strokes?: readonly Stroke[];
  drawing?: "pen" | "eraser";
  onStroke?: (points: readonly Point[]) => void;
  onErase?: (id: string) => void;
  cursors?: readonly BoardCursor[];
  follow?: string;
}
export function Whiteboard(props: BoardProps<StickyNote> & Drawing) {
  return <Board {...props} />;
}

function arrowhead(cx: CanvasRenderingContext2D, from: Point, tip: Point, size: number) {
  const angle = Math.atan2(tip.y - from.y, tip.x - from.x);
  cx.beginPath();
  cx.moveTo(tip.x, tip.y);
  for (const turn of [-0.42, 0.42]) {
    cx.lineTo(tip.x - size * Math.cos(angle + turn), tip.y - size * Math.sin(angle + turn));
  }
  cx.closePath();
  cx.fill();
}

interface WorldBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}
interface CachedPath extends WorldBounds {
  path: Path2D;
}

const routePathCache = new WeakMap<readonly Point[], CachedPath>();
const strokePathCache = new WeakMap<readonly Point[], CachedPath>();

function pointBounds(points: readonly Point[]): WorldBounds {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const p = points[i]!;
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY };
}

function cachedRoute(points: readonly Point[]): CachedPath {
  let entry = routePathCache.get(points);
  if (!entry) {
    entry = { path: new Path2D(routePath(points)), ...pointBounds(points) };
    routePathCache.set(points, entry);
  }
  return entry;
}

function cachedStroke(points: readonly Point[]): CachedPath {
  let entry = strokePathCache.get(points);
  if (!entry) {
    const path = new Path2D();
    if (points.length) {
      path.moveTo(points[0]!.x, points[0]!.y);
      for (let i = 0; i < points.length; i++) path.lineTo(points[i]!.x, points[i]!.y);
    }
    entry = { path, ...pointBounds(points) };
    strokePathCache.set(points, entry);
  }
  return entry;
}

// Keep a 1x viewport overscan margin so native pan drags never expose un-drawn edges or strokes before onPanEnd.
function visibleWorld(view: BoardViewport, viewport: { width: number; height: number }): WorldBounds | undefined {
  if (viewport.width <= 0 || viewport.height <= 0 || view.zoom <= 0) return undefined;
  const padX = viewport.width / view.zoom;
  const padY = viewport.height / view.zoom;
  return {
    minX: -view.x / view.zoom - padX,
    minY: -view.y / view.zoom - padY,
    maxX: (viewport.width - view.x) / view.zoom + padX,
    maxY: (viewport.height - view.y) / view.zoom + padY,
  };
}

function intersects(minX: number, minY: number, maxX: number, maxY: number, box?: WorldBounds) {
  return !box || (maxX >= box.minX && minX <= box.maxX && maxY >= box.minY && minY <= box.maxY);
}

function Board(props: BoardProps<Item> & Drawing & Custom) {
  const size = signal({ width: 0, height: 0 });
  const camera = signal({ x: 0, y: 0, zoom: 1 });
  const zoom = computed(() => camera().zoom);
  const pan = motion();
  const ink = signal<readonly Point[]>([]);
  let pointer: number | undefined;
  let gridCache: { key: string; path: Path2D } | undefined;
  function gridPath(width: number, height: number, pitch: number): Path2D {
    const qPitch = Math.round(pitch * 100) / 100;
    const key = `${Math.ceil(width)}:${Math.ceil(height)}:${qPitch}`;
    if (gridCache?.key === key) return gridCache.path;
    const path = new Path2D();
    const limitX = width + qPitch;
    const limitY = height + qPitch;
    for (let j = 0; j < limitY; j += qPitch) {
      path.moveTo(0, j + 0.8);
      path.lineTo(limitX, j + 0.8);
    }
    gridCache = { key, path };
    return path;
  }
  function track(e: GestureResponderEvent) {
    if (pointer !== e.identifier) return;
    const { x, y, zoom: z } = camera();
    const points = [...e.coalesced, e].map(sample => ({
      x: (sample.locationX - x) / z, y: (sample.locationY - y) / z,
    }));
    if (props.drawing === "pen") {
      ink.set([...ink(), ...points]);
    } else {
      // Fast strokes can have samples farther apart than the eraser diameter.
      const hit = props.strokes?.find(line => points.some(q =>
        distanceTo(line.points, q) <= 12 / z));
      if (hit) props.onErase?.(hit.id);
    }
  }
  effect(() => {
    const cursor = props.cursors?.find(c => c.id === props.follow);
    if (!cursor) return;
    const z = untracked(camera).zoom;
    camera.set({ x: size().width / 2 - cursor.x * z, y: size().height / 2 - cursor.y * z, zoom: z });
  });
  // Both edge endpoints and node transforms follow the same native pan values.
  const selected = (id: string) => id === props.selected || !!props.selection?.includes(id);
  const groupDrag = motion();
  const offsets = new Map<string, ReturnType<typeof motion>>();
  const offset = (id: string) => {
    if (selected(id) && (props.selection?.length ?? 0) > 1) return groupDrag;
    if (!offsets.has(id)) offsets.set(id, motion());
    return offsets.get(id)!;
  };
  const nodeMap = computed(() => new Map(props.nodes.map(n => [n.id, n])));
  const groupNodes = computed(() => props.nodes.filter(node => !selectable(node)));
  const selectableNodes = computed(() => props.nodes.filter(selectable));
  const edgeLabels = computed(() => props.edges.flatMap(edge =>
    edge.label ? [{ key: edge.id ?? edge.from + "\n" + edge.to, dimmed: edge.dimmed, ...edge.label }] : []));
  effect(() => {
    const nodes = nodeMap();
    for (const id of offsets.keys()) if (!nodes.has(id)) offsets.delete(id);
  });
  const framing = computed(() => {
    const { width, height } = size();
    if (width < 1 || height < 1) return;
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const node of props.nodes) {
      left = Math.min(left, node.x);
      top = Math.min(top, node.y);
      right = Math.max(right, node.x + widthOf(node));
      bottom = Math.max(bottom, node.y + heightOf(node));
    }
    for (const frame of props.frames ?? []) {
      left = Math.min(left, frame.x);
      top = Math.min(top, frame.y);
      right = Math.max(right, frame.x + frame.width);
      bottom = Math.max(bottom, frame.y + frame.height);
    }
    for (const edge of props.edges) {
      if (edge.label) {
        left = Math.min(left, edge.label.x);
        top = Math.min(top, edge.label.y);
        right = Math.max(right, edge.label.x + edge.label.width);
        bottom = Math.max(bottom, edge.label.y + edge.label.height);
      }
      if (edge.points) {
        for (const point of edge.points) {
          left = Math.min(left, point.x);
          right = Math.max(right, point.x);
          top = Math.min(top, point.y);
          bottom = Math.max(bottom, point.y);
        }
      }
    }
    for (const line of props.strokes ?? []) {
      for (const point of line.points) {
        left = Math.min(left, point.x);
        right = Math.max(right, point.x);
        top = Math.min(top, point.y);
        bottom = Math.max(bottom, point.y);
      }
    }
    if (left === Infinity) return;
    const inset = width < 660 ? 12 : 24;
    const availableHeight = Math.max(1, height - 48);
    const z = Math.min(1.25,
      Math.max(1, width - 2 * inset) / Math.max(1, right - left),
      Math.max(1, availableHeight - 2 * inset) / Math.max(1, bottom - top));
    return { x: (width - (left + right) * z) / 2, y: (availableHeight - (top + bottom) * z) / 2, zoom: z, left, top, inset };
  });
  // The last view that the board framed itself. A resize frames again only while it is still on screen.
  let framed: ReturnType<typeof camera> | undefined;
  function frame(x: number, y: number, z: number) {
    framed = { x, y, zoom: z };
    camera.set(framed);
  }
  function open() {
    const next = framing();
    const z = props.readableZoom;
    if (next && z && next.zoom < z) {
      frame(next.inset - next.left * z, next.inset - next.top * z, z);
    } else fit();
  }
  function fit() {
    const next = framing();
    if (next) frame(next.x, next.y, next.zoom);
  }
  // A long dependency chain can need less than 1%. Allow one step out
  // beyond Fit, without making a wheel gesture disappear into empty space.
  const minZoom = () => Math.min(0.05, (framing()?.zoom ?? 1) * 0.8);
  // Derived host keys can read the positions and be recomputed after a
  // drag. Reframe only when the key itself changes.
  const fitKey = computed(() => props.fitKey);
  function applyKey(saved: BoardProps<Item>["fitKey"]) {
    if (saved && typeof saved !== "string" && [saved.x, saved.y, saved.zoom].every(Number.isFinite)) {
      const z = Math.max(minZoom(), Math.min(2, saved.zoom));
      const v = camera();
      if (saved.x !== v.x || saved.y !== v.y || z !== v.zoom) camera.set({ x: saved.x, y: saved.y, zoom: z });
    } else open();
  }
  effect(() => {
    const key = fitKey();
    untracked(() => { if (size().width) applyKey(key); });
  });
  effect(() => {
    const viewport = camera();
    untracked(() => { if (size().width) props.onViewportChange?.(viewport); });
  });
  function zoomBy(factor: number, anchor = { x: size().width / 2, y: size().height / 2 }) {
    const old = camera();
    const z = Math.max(minZoom(), Math.min(2, old.zoom * factor));
    camera.set({
      x: anchor.x + (old.x - anchor.x) * z / old.zoom,
      y: anchor.y + (old.y - anchor.y) * z / old.zoom,
      zoom: z,
    });
  }
  function translate(delta: Point) {
    const { x, y, zoom: z } = camera();
    camera.set({ x: x + delta.x, y: y + delta.y, zoom: z });
  }
  effect(() => {
    const register = props.controls;
    if (!register) return;
    untracked(() => register({
      panBy: translate, fit,
      zoomTo: z => { if (Number.isFinite(z) && z > 0) zoomBy(z / camera().zoom); },
    }));
    cleanup(() => register(null));
  });
  // One pattern for each edge, in their order. An edge without points has an empty route.
  const dashes = computed(() => routeDashes(props.edges.map(({ points, dashed }) => ({ points: points ?? [], dashed }))));
  const geometry = computed(() => props.edges.flatMap(({ id, points }) =>
    id !== undefined && points && points.length > 1 ? [{ id, line: routeGeometry(points) }] : []));
  function edgeAt(point: Point) {
    const near = geometry().map(({ id, line }) => ({ id, away: distanceTo(line, point) }))
      .sort((a, b) => a.away - b.away)[0];
    return near && near.away <= 8 / camera().zoom ? near.id : undefined;
  }
  // A box keeps its center while `scale` grows it, so shift it back to its top left corner.
  // Camera pan lives on the shared layer view, so panning does not re-layout individual nodes.
  const placeLocal = (box: Point, width: number, height: number) => {
    const z = zoom();
    return { width, height, left: box.x * z + width * (z - 1) / 2, top: box.y * z + height * (z - 1) / 2 };
  };
  function reset(v: ReturnType<typeof motion>) {
    v.x.set(0);
    v.y.set(0);
  }
  return (
    <View class="flex-1 overflow-hidden bg-background" testID={props.testID}
      onLayout={({ bounds }) => {
        if (!bounds.size.width || !bounds.size.height) return;
        if (bounds.size.width === size().width && bounds.size.height === size().height) return;
        const first = !size().width;
        size.set(bounds.size);
        if (first) applyKey(fitKey());
        else if (camera() === framed) open();
      }}
      onWheel={e => {
        if (props.wheel === "pan" && !e.modifiers.control && !e.modifiers.platform) {
          const step = e.deltaMode === "lines" ? -16 : -1;
          translate({ x: e.delta.x * step, y: e.delta.y * step });
        } else zoomBy(Math.exp(-e.delta.y * (e.deltaMode === "lines" ? 0.12 : 0.003)), e.position);
      }}
      onPinch={e => zoomBy(1 + e.delta, e.position)}>
      <Canvas class="absolute inset-0" style={{ pointerEvents: "none" }} draw={(cx, canvasSize) => {
        const { x, y, zoom: z } = camera();
        const pitch = Math.max(14, 22 * z);
        const ox = ((x % pitch) + pitch) % pitch;
        const oy = ((y % pitch) + pitch) % pitch;
        cx.strokeStyle = colorToken("board-grid", token("border"));
        cx.lineWidth = 1.6;
        cx.setLineDash([1.6, Math.max(1, pitch - 1.6)]);
        cx.translate(ox - pitch, oy - pitch);
        cx.stroke(gridPath(canvasSize.width, canvasSize.height, pitch));
      }} />
      <View class="absolute" style={{
        left: camera().x, top: camera().y, width: size().width, height: size().height, pointerEvents: "none",
        transform: [{ translateX: pan.x }, { translateY: pan.y }],
      }}>
        <Each of={groupNodes()} key={node => node.id}>
          {node => <View testID={props.testID + "-group-" + node().id} class="absolute"
            style={{ ...placeLocal(node(), widthOf(node()), heightOf(node())), pointerEvents: "none",
              transform: [{ scale: zoom() }] }}>
            {props.renderNode?.(node as () => DiagramNode, { selected: () => false })}
          </View>}
        </Each>
      </View>
      <Canvas class="absolute inset-0" pan={pan} testID={props.testID + "-surface"}
        onPanEnd={e => { if (!e.cancelled) translate(e.translation); reset(pan); }}
        onPress={props.onSurfacePress || props.onSelectEdge ? e => {
          const { x, y, zoom: z } = camera();
          const point = {x: (e.position.x - x) / z, y: (e.position.y - y) / z};
          const edge = props.onSelectEdge && edgeAt(point);
          if (edge !== undefined) props.onSelectEdge?.(edge);
          else props.onSurfacePress?.(point);
        } : undefined}
        draw={(cx, canvasSize) => {
          const view = camera();
          const { x, y, zoom: z } = view;
          const bounds = visibleWorld(view, canvasSize);
          cx.translate(pan.x.add(x), pan.y.add(y));
          if (props.frames?.length) {
            const frameStyle = framePaint();
            cx.fillStyle = frameStyle.color;
            cx.globalAlpha = frameStyle.alpha;
            for (const frame of props.frames) {
              if (!intersects(frame.x, frame.y, frame.x + frame.width, frame.y + frame.height, bounds)) continue;
              cx.fillRect(frame.x * z, frame.y * z, frame.width * z, frame.height * z);
            }
            cx.globalAlpha = 1;
          }
          const nodes = nodeMap();
          const connector = connectorColor();
          const primary = token("primary");
          const movable = !!props.onMove;
          const patterns = dashes();
          for (const [index, edge] of props.edges.entries()) {
            const { from, to, axis, active: lit, points } = edge;
            const a = nodes.get(from), b = nodes.get(to);
            if (!a || !b) continue;
            const active = lit || selected(from) || selected(to);
            const color = active ? primary : edge.tone ? token(edge.tone) : connector;
            if (points && points.length > 1) {
              const route = cachedRoute(points);
              if (!intersects(route.minX, route.minY, route.maxX, route.maxY, bounds)) continue;
              cx.globalAlpha = edge.dimmed ? 0.3 : 1;
              cx.strokeStyle = color;
              cx.save();
              cx.scale(z, z);
              cx.setLineDash(patterns[index]!);
              // Keep a hairline visible when the whole graph is far away.
              cx.lineWidth = Math.max(edge.width ?? 1.6, (active ? 2 : 1) / z);
              cx.stroke(route.path);
              cx.setLineDash([]);
              cx.fillStyle = color;
              const head = 6 + cx.lineWidth * 2;
              const arrows = edge.arrows ?? "end";
              if (arrows === "end" || arrows === "both") arrowhead(cx, points[points.length - 2]!, points[points.length - 1]!, head);
              if (arrows === "start" || arrows === "both") arrowhead(cx, points[1]!, points[0]!, head);
              cx.restore();
              continue;
            }
            const wa = widthOf(a), ha = heightOf(a), wb = widthOf(b), hb = heightOf(b);
            const vertical = axis ? axis === "vertical" :
              Math.abs(a.x - b.x) < Math.max(wa, wb) && Math.abs(a.y - b.y) >= ha;
            const direction = (vertical ? b.y >= a.y : b.x >= a.x) ? 1 : -1;
            const dx = vertical ? 0 : direction;
            const dy = vertical ? direction : 0;
            const axW = a.x + (1 + dx) * wa / 2;
            const bxW = b.x + (1 - dx) * wb / 2;
            const ayW = a.y + (1 + dy) * ha / 2;
            const byW = b.y + (1 - dy) * hb / 2;
            if (!intersects(Math.min(axW, bxW) - 16, Math.min(ayW, byW) - 16,
              Math.max(axW, bxW) + 16, Math.max(ayW, byW) + 16, bounds)) continue;
            cx.globalAlpha = edge.dimmed ? 0.3 : 1;
            cx.strokeStyle = color;
            cx.lineWidth = edge.width ?? 1.6;
            if (active) cx.lineWidth = Math.max(2.5, cx.lineWidth);
            cx.setLineDash(edge.dashed ? [6, 4] : []);
            const ax0 = axW * z, bx0 = bxW * z, ay0 = ayW * z, by0 = byW * z;
            const arrows = edge.arrows ?? "end";
            if (!movable) {
              const mid = vertical ? (ay0 + by0) * 0.5 : (ax0 + bx0) * 0.5;
              cx.beginPath();
              cx.moveTo(ax0, ay0);
              if (vertical) cx.bezierCurveTo(ax0, mid, bx0, mid, bx0, by0);
              else cx.bezierCurveTo(mid, ay0, mid, by0, bx0, by0);
              cx.stroke();
              if (arrows !== "none") {
                cx.setLineDash([]);
                cx.beginPath();
                if (arrows === "end" || arrows === "both") {
                  cx.moveTo(bx0 - (7 * dx + 4 * dy), by0 - (7 * dy + 4 * dx));
                  cx.lineTo(bx0, by0);
                  cx.lineTo(bx0 - (7 * dx - 4 * dy), by0 - (7 * dy - 4 * dx));
                }
                if (arrows === "start" || arrows === "both") {
                  cx.moveTo(ax0 + (7 * dx + 4 * dy), ay0 + (7 * dy + 4 * dx));
                  cx.lineTo(ax0, ay0);
                  cx.lineTo(ax0 + (7 * dx - 4 * dy), ay0 + (7 * dy - 4 * dx));
                }
                cx.stroke();
              }
              continue;
            }
            const oa = offset(from), ob = offset(to);
            const ax = oa.x.add(ax0), bx = ob.x.add(bx0);
            const ay = oa.y.add(ay0), by = ob.y.add(by0);
            const mid = vertical ? ay.add(by).mul(0.5) : ax.add(bx).mul(0.5);
            cx.beginPath();
            cx.moveTo(ax, ay);
            if (vertical) cx.bezierCurveTo(ax, mid, bx, mid, bx, by);
            else cx.bezierCurveTo(mid, ay, mid, by, bx, by);
            cx.stroke();
            if (arrows !== "none") {
              cx.setLineDash([]);
              cx.beginPath();
              if (arrows === "end" || arrows === "both") {
                cx.moveTo(ob.x.add(bx0 - (7 * dx + 4 * dy)), ob.y.add(by0 - (7 * dy + 4 * dx)));
                cx.lineTo(bx, by);
                cx.lineTo(ob.x.add(bx0 - (7 * dx - 4 * dy)), ob.y.add(by0 - (7 * dy - 4 * dx)));
              }
              if (arrows === "start" || arrows === "both") {
                cx.moveTo(oa.x.add(ax0 + (7 * dx + 4 * dy)), oa.y.add(ay0 + (7 * dy + 4 * dx)));
                cx.lineTo(ax, ay);
                cx.lineTo(oa.x.add(ax0 + (7 * dx - 4 * dy)), oa.y.add(ay0 + (7 * dy - 4 * dx)));
              }
              cx.stroke();
            }
          }
          cx.globalAlpha = 1;
        }} />
      <View class="absolute" style={{
        left: camera().x, top: camera().y, width: size().width, height: size().height, pointerEvents: "box-none",
        transform: [{ translateX: pan.x }, { translateY: pan.y }],
      }}>
        <Each of={props.frames ?? []} key={frame => frame.id}>
          {frame => <View testID={props.testID + "-frame-" + frame().id}
            class="absolute rounded-xl border border-primary/30 p-3"
            style={{pointerEvents: "none", left: frame().x * zoom(),
              top: frame().y * zoom(), width: frame().width * zoom(),
              height: frame().height * zoom()}}>
            <Text class="text-xs font-semibold text-foreground line-clamp-1">{frame().title}</Text>
          </View>}
        </Each>
        <Each of={edgeLabels()} key={label => label.key}>
          {label => <View class="absolute items-center justify-center rounded border border-border bg-card"
            style={{ ...placeLocal(label(), label().width, label().height), pointerEvents: "none", opacity: label().dimmed ? 0.3 : 1,
              transform: [{ scale: zoom() }] }}>
            <Text class="font-mono text-[11px] leading-4 text-foreground line-clamp-1">{label().text}</Text>
          </View>}
        </Each>
        <Each of={selectableNodes()} key={node => node.id}>
          {node => {
            const drag = () => offset(node().id);
            const chosen = () => selected(node().id);
            const note = () => {
              const item = node();
              return "color" in item ? item : undefined;
            };
            const compact = () => { const n = node(); return "state" in n && n.compact; };
            const icon = () => {
              const item = node();
              return "icon" in item && item.icon ? item.icon : badge().icon;
            };
            const badge = () => {
              const item = node();
              return runStyles["state" in item ? item.state : "queued"];
            };
            return (
              <View role="button" accessible accessibilityLabel={node().accessibilityLabel ?? [node().title, node().caption].filter(Boolean).join(", ")}
                accessibilityState={{ selected: chosen() }} testID={props.testID + "-node-" + node().id}
                pan={props.onMove ? drag() : pan}
                onPanEnd={e => {
                  if (!props.onMove) {
                    if (!e.cancelled) translate(e.translation);
                    reset(pan);
                    return;
                  }
                  if (!e.cancelled) props.onMove(node().id, {
                    x: node().x + e.translation.x / camera().zoom,
                    y: node().y + e.translation.y / camera().zoom,
                  });
                  reset(drag());
                }}
                onPress={e => {
                  if (e.clickCount === 2 && props.onEdit) props.onEdit(node().id);
                  else props.onSelect(node().id, e.modifiers.shift);
                }}
                class={props.renderNode ? "absolute focus-visible:ring-2" : `absolute justify-center gap-1 rounded-xl bg-card shadow-sm focus-visible:ring-2 ${compact() ? "px-2" : "px-3"} ${chosen() ? "border-2 border-primary" : "border border-border"}`}
                style={{
                  ...placeLocal(node(), widthOf(node()), heightOf(node())), borderRadius: token("radius"),
                  pointerEvents: props.surfaceOnly ? "none" : "auto",
                  transform: props.onMove
                    ? [{ translateX: drag().x }, { translateY: drag().y }, { scale: zoom() }]
                    : [{ scale: zoom() }],
                  ...(note() ? { backgroundColor: noteColor(`note-${note()!.color}`) } : {}),
                  ...(note()?.shape === "ellipse" ? { borderRadius: 80, paddingHorizontal: 24 } : {}),
                  ...(note()?.shape === "label" ? { backgroundColor: "transparent", borderWidth: chosen() ? 2 : 0 } : {}),
                }}>
                <If when={!props.renderNode} else={props.renderNode?.(node as () => DiagramNode, { selected: chosen })}>
                  <If when={note()} else={
                    <View class="flex-row items-center gap-2">
                      <View class={(compact() ? "size-6 " : "size-9 ") + "items-center justify-center rounded-lg " + badge().tint}>
                        <Icon name={icon()} size={compact() ? 16 : 20} class={badge().color} />
                      </View>
                      <View class="flex-1 gap-1">
                        <Text class={compact() ? "text-sm font-semibold leading-4 text-foreground line-clamp-2" : "text-sm font-semibold leading-5 text-foreground line-clamp-2"}>{node().title}</Text>
                        <Text class="text-xs leading-4 text-muted-foreground line-clamp-1">{node().caption}</Text>
                      </View>
                    </View>
                  }>
                    <View class="flex-1 justify-between py-4">
                      <Text class={note()?.shape === "label" ? "text-lg font-semibold text-foreground" :
                        `text-base font-medium leading-5 line-clamp-4 text-[${noteColor("note-foreground")}]`}>{node().title}</Text>
                      <View class="flex-row items-center gap-1">
                        <Text class={note()?.shape === "label" ? "flex-1 text-xs text-muted-foreground" :
                          `flex-1 text-xs font-medium line-clamp-1 text-[${noteColor("note-muted-foreground")}]`}>{node().caption}</Text>
                        <If when={note()?.comments}>
                          <View class="flex-row items-center gap-1 rounded-full bg-card px-1.5 py-1" testID={props.testID + "-pin-" + node().id}>
                            <Icon name={note()?.resolved ? "circle-check" : "message-circle"} size={12} class="text-primary" />
                            <Text class="text-xs font-semibold text-foreground">{note()?.comments}</Text>
                          </View>
                        </If>
                      </View>
                    </View>
                  </If>
                </If>
              </View>
            );
          }}
        </Each>
        <Each of={props.pins ?? []} key={pin => pin.id}>
          {pin =>
            <View class="absolute size-8 items-center justify-center rounded-full rounded-bl-sm bg-primary shadow-sm"
              testID={props.testID + "-marker-" + pin().id} role="button" accessible accessibilityLabel={pin().label}
              hitSlop={6} onPress={() => props.onPin?.(pin().id)}
              style={{left: pin().x * zoom(), top: pin().y * zoom() - 32}}>
              <Icon name="message-circle" class="text-primary-foreground" size={16} />
            </View>}
        </Each>
        <Each of={props.cursors ?? []} key={cursor => cursor.id}>
          {cursor =>
            <View class="absolute items-start" style={{pointerEvents: "none",
              left: cursor().x * zoom(), top: cursor().y * zoom()}}>
              <Icon name="mouse-pointer-2" size={20} class="text-primary" />
              <View class="ml-4 -mt-1 rounded-lg rounded-tl-sm bg-primary px-2 py-1 shadow-sm">
                <Text class="text-xs font-semibold text-primary-foreground">{cursor().name}</Text>
              </View>
            </View>
          }
        </Each>
      </View>
      <If when={props.strokes?.length}>
        <Canvas class="absolute inset-0" style={{ pointerEvents: "none" }} draw={(cx, canvasSize) => {
          const view = camera();
          const { x, y, zoom: z } = view;
          const bounds = visibleWorld(view, canvasSize);
          cx.translate(pan.x.add(x), pan.y.add(y));
          cx.scale(z, z);
          cx.strokeStyle = token("primary");
          cx.lineWidth = 3;
          cx.lineCap = "round";
          cx.lineJoin = "round";
          for (const path of props.strokes ?? []) {
            if (!path.points.length) continue;
            const entry = cachedStroke(path.points);
            if (!intersects(entry.minX - 6, entry.minY - 6, entry.maxX + 6, entry.maxY + 6, bounds)) continue;
            cx.stroke(entry.path);
          }
        }} />
      </If>
      <If when={props.drawing}>
        <Canvas class="absolute inset-0" style={{ pointerEvents: "none" }} draw={cx => {
          const points = ink();
          if (!points.length) return;
          const { x, y, zoom: z } = camera();
          cx.translate(pan.x.add(x), pan.y.add(y));
          cx.scale(z, z);
          cx.strokeStyle = token("primary");
          cx.lineWidth = 3;
          cx.lineCap = "round";
          cx.lineJoin = "round";
          cx.beginPath();
          cx.moveTo(points[0]!.x, points[0]!.y);
          for (let i = 0; i < points.length; i++) cx.lineTo(points[i]!.x, points[i]!.y);
          cx.stroke();
        }} />
      </If>
      <If when={props.drawing}>
        <View class="absolute inset-0" testID={props.testID + "-ink"}
          onTouchStart={e => {
            if (pointer !== undefined) return;
            pointer = e.identifier;
            track(e);
          }}
          onTouchMove={track}
          onTouchCancel={() => { pointer = undefined; ink.set([]); }}
          onTouchEnd={e => {
            if (pointer !== e.identifier) return;
            track(e);
            if (ink().length) props.onStroke?.(ink());
            ink.set([]);
            pointer = undefined;
          }} />
      </If>
      <View class="absolute bottom-3 right-3">
        <ZoomBar testID={props.testID} zoom={zoom()} labels={props.labels} onZoom={zoomBy} onFit={fit} />
      </View>
    </View>
  );
}
