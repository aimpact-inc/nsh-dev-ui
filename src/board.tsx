import { Text } from "nsh-design/typography";
import { colorToken } from "nsh-design/themes";
import { connectorColor, framePaint, noteColor } from "./palette.ts";
import { cleanup, computed, effect, untracked, Canvas, token, createAnimatedValue, signal, View, type Point, type GestureResponderEvent } from "nsh";
import { ZoomBar } from "./tools.tsx";
import { Icon, type IconName } from "nsh-design/icons";
import { runStyles, type RunState } from "./activity.tsx";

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
export interface Connection {
  from: string;
  to: string;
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

export interface BoardProps<T extends BoardNode> {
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
  pins?: readonly BoardPin[];
  onPin?: (id: string) => void;
  labels: { zoomIn: string; zoomOut: string; fit: string };
}

type Item = WorkflowNode | StickyNote;
const widthOf = (item: Item) => "color" in item ? 156 : item.compact ? 168 : 188;
const heightOf = (item: Item) => "color" in item ? 138 : item.compact ? 66 : 78;
const motion = () => ({ x: createAnimatedValue(0), y: createAnimatedValue(0) });

export function Workflow(props: BoardProps<WorkflowNode>) {
  return <Board {...props} />;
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

// Fast strokes can have samples farther apart than the eraser diameter.
function touchesStroke(points: readonly Point[], point: Point, radius: number) {
  return points.some((b, index) => {
    const a = points[index - 1] ?? b;
    const dx = b.x - a.x, dy = b.y - a.y;
    const length2 = dx * dx + dy * dy;
    const t = length2 === 0 ? 0 : Math.min(1, Math.max(0,
      ((point.x - a.x) * dx + (point.y - a.y) * dy) / length2));
    return Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy) <= radius;
  });
}

function Board(props: BoardProps<Item> & Drawing) {
  const size = signal({ width: 0, height: 0 });
  const camera = signal({ x: 0, y: 0, zoom: 1 });
  const pan = motion();
  const ink = signal<readonly Point[]>([]);
  let pointer: number | undefined;
  function track(e: GestureResponderEvent) {
    if (pointer !== e.identifier) return;
    const { x, y, zoom } = camera();
    const points = [...e.coalesced, e].map(sample => ({
      x: (sample.locationX - x) / zoom, y: (sample.locationY - y) / zoom,
    }));
    if (props.drawing === "pen") {
      ink.set([...ink(), ...points]);
    } else {
      const hit = props.strokes?.find(line => points.some(q =>
        touchesStroke(line.points, q, 12 / zoom)));
      if (hit) props.onErase?.(hit.id);
    }
  }
  effect(() => {
    const cursor = props.cursors?.find(c => c.id === props.follow);
    if (!cursor) return;
    const zoom = untracked(camera).zoom;
    camera.set({ x: size().width / 2 - cursor.x * zoom, y: size().height / 2 - cursor.y * zoom, zoom });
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
    for (const line of props.strokes ?? []) for (const point of line.points) {
      left = Math.min(left, point.x);
      right = Math.max(right, point.x);
      top = Math.min(top, point.y);
      bottom = Math.max(bottom, point.y);
    }
    if (left === Infinity) return;
    const inset = width < 660 ? 12 : 24;
    const availableHeight = Math.max(1, height - 48);
    const zoom = Math.min(1.25,
      Math.max(1, width - 2 * inset) / Math.max(1, right - left),
      Math.max(1, availableHeight - 2 * inset) / Math.max(1, bottom - top));
    return { x: (width - (left + right) * zoom) / 2, y: (availableHeight - (top + bottom) * zoom) / 2, zoom };
  });
  function fit() {
    const next = framing();
    if (next) camera.set(next);
  }
  // A long dependency chain can need less than 1%. Allow one step out
  // beyond Fit, without making a wheel gesture disappear into empty space.
  const minZoom = () => Math.min(0.05, (framing()?.zoom ?? 1) * 0.8);
  // Derived host keys can read the positions and be recomputed after a
  // drag. Reframe only when the key itself changes.
  const fitKey = computed(() => props.fitKey);
  function applyKey(saved: BoardProps<Item>["fitKey"]) {
    if (saved && typeof saved !== "string" && [saved.x, saved.y, saved.zoom].every(Number.isFinite)) {
      const zoom = Math.max(minZoom(), Math.min(2, saved.zoom));
      const v = camera();
      if (saved.x !== v.x || saved.y !== v.y || zoom !== v.zoom) camera.set({ x: saved.x, y: saved.y, zoom });
    } else fit();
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
    const zoom = Math.max(minZoom(), Math.min(2, old.zoom * factor));
    camera.set({
      x: anchor.x + (old.x - anchor.x) * zoom / old.zoom,
      y: anchor.y + (old.y - anchor.y) * zoom / old.zoom,
      zoom,
    });
  }
  function translate(delta: Point) {
    const { x, y, zoom } = camera();
    camera.set({ x: x + delta.x, y: y + delta.y, zoom });
  }
  effect(() => {
    const register = props.controls;
    if (!register) return;
    untracked(() => register({
      panBy: translate, fit,
      zoomTo: zoom => { if (Number.isFinite(zoom) && zoom > 0) zoomBy(zoom / camera().zoom); },
    }));
    cleanup(() => register(null));
  });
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
        else fit();
      }}
      onWheel={e => zoomBy(Math.exp(-e.delta.y * (e.deltaMode === "lines" ? 0.12 : 0.003)), e.position)}
      onPinch={e => zoomBy(1 + e.delta, e.position)}>
      <Canvas class="absolute inset-0" pan={pan} testID={props.testID + "-surface"}
        onPanEnd={e => { if (!e.cancelled) translate(e.translation); reset(pan); }}
        onPress={props.onSurfacePress ? e => {
          const { x, y, zoom } = camera();
          props.onSurfacePress?.({x: (e.position.x - x) / zoom, y: (e.position.y - y) / zoom});
        } : undefined}
        draw={(cx, size) => {
          const { x, y, zoom } = camera();
          const pitch = Math.max(14, 22 * zoom);
          cx.fillStyle = colorToken("board-grid", token("border"));
          for (let i = x % pitch; i < size.width; i += pitch) {
            for (let j = y % pitch; j < size.height; j += pitch) cx.fillRect(i, j, 1.6, 1.6);
          }
          const frameStyle = framePaint();
          cx.fillStyle = frameStyle.color;
          cx.globalAlpha = frameStyle.alpha;
          for (const frame of props.frames ?? []) {
            cx.fillRect(pan.x.add(x + frame.x * zoom), pan.y.add(y + frame.y * zoom),
              frame.width * zoom, frame.height * zoom);
          }
          cx.globalAlpha = 1;
          const nodes = new Map(props.nodes.map(n => [n.id, n]));
          for (const id of offsets.keys()) if (!nodes.has(id)) offsets.delete(id);
          const connector = connectorColor();
          for (const { from, to, axis, active: lit } of props.edges) {
            const a = nodes.get(from), b = nodes.get(to);
            if (!a || !b) continue;
            const vertical = axis ? axis === "vertical" :
              Math.abs(a.x - b.x) < Math.max(widthOf(a), widthOf(b)) && Math.abs(a.y - b.y) >= heightOf(a);
            const direction = (vertical ? b.y >= a.y : b.x >= a.x) ? 1 : -1;
            const dx = vertical ? 0 : direction;
            const dy = vertical ? direction : 0;
            const ax = pan.x.add(offset(from).x).add(x + (a.x + (1 + dx) * widthOf(a) / 2) * zoom);
            const bx = pan.x.add(offset(to).x).add(x + (b.x + (1 - dx) * widthOf(b) / 2) * zoom);
            const ay = pan.y.add(offset(from).y).add(y + (a.y + (1 + dy) * heightOf(a) / 2) * zoom);
            const by = pan.y.add(offset(to).y).add(y + (b.y + (1 - dy) * heightOf(b) / 2) * zoom);
            const mid = vertical ? ay.add(by).mul(0.5) : ax.add(bx).mul(0.5);
            const active = lit || selected(from) || selected(to);
            cx.strokeStyle = active ? token("primary") : connector;
            cx.lineWidth = active ? 2.5 : 1.6;
            cx.beginPath();
            cx.moveTo(ax, ay);
            if (vertical) cx.bezierCurveTo(ax, mid, bx, mid, bx, by);
            else cx.bezierCurveTo(mid, ay, mid, by, bx, by);
            cx.moveTo(bx.sub(7 * dx + 4 * dy), by.sub(7 * dy + 4 * dx));
            cx.lineTo(bx, by);
            cx.lineTo(bx.sub(7 * dx - 4 * dy), by.sub(7 * dy - 4 * dx));
            cx.stroke();
          }
        }} />
      <Each of={props.frames ?? []} key={frame => frame.id}>
        {frame => <View testID={props.testID + "-frame-" + frame().id}
          class="absolute rounded-xl border border-primary/30 p-3"
          style={{pointerEvents: "none", left: camera().x + frame().x * camera().zoom,
            top: camera().y + frame().y * camera().zoom, width: frame().width * camera().zoom,
            height: frame().height * camera().zoom, transform: [{translateX: pan.x}, {translateY: pan.y}]}}>
          <Text class="text-xs font-semibold text-foreground line-clamp-1">{frame().title}</Text>
        </View>}
      </Each>
      <Each of={props.nodes} key={node => node.id}>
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
            <View role="button" accessible accessibilityLabel={node().accessibilityLabel ?? node().title + ", " + node().caption}
              accessibilityState={{ selected: chosen() }} testID={props.testID + "-node-" + node().id}
              pan={props.onMove ? drag() : undefined}
              onPanEnd={e => {
                if (!e.cancelled) props.onMove?.(node().id, {
                  x: node().x + e.translation.x / camera().zoom,
                  y: node().y + e.translation.y / camera().zoom,
                });
                reset(drag());
              }}
              onPress={e => {
                if (e.clickCount === 2 && props.onEdit) props.onEdit(node().id);
                else props.onSelect(node().id, e.modifiers.shift);
              }}
              class={`absolute justify-center gap-1 rounded-xl bg-card shadow-sm focus-visible:ring-2 ${compact() ? "px-2" : "px-3"} ${chosen() ? "border-2 border-primary" : "border border-border"}`}
              style={{
                width: widthOf(node()), height: heightOf(node()), borderRadius: token("radius"),
                pointerEvents: props.surfaceOnly ? "none" : "auto",
                left: camera().x + node().x * camera().zoom + widthOf(node()) * (camera().zoom - 1) / 2,
                top: camera().y + node().y * camera().zoom + heightOf(node()) * (camera().zoom - 1) / 2,
                transform: [{ translateX: pan.x.add(drag().x) }, { translateY: pan.y.add(drag().y) }, { scale: camera().zoom }],
                ...(note() ? { backgroundColor: noteColor(`note-${note()!.color}`) } : {}),
                ...(note()?.shape === "ellipse" ? { borderRadius: 80, paddingHorizontal: 24 } : {}),
                ...(note()?.shape === "label" ? { backgroundColor: "transparent", borderWidth: chosen() ? 2 : 0 } : {}),
              }}>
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
            </View>
          );
        }}
      </Each>
      <If when={props.strokes || props.drawing}>
        <Canvas class="absolute inset-0" style={{ pointerEvents: "none" }} draw={cx => {
          const { x, y, zoom } = camera();
          cx.translate(pan.x.add(x), pan.y.add(y));
          cx.scale(zoom, zoom);
          cx.strokeStyle = token("primary");
          cx.lineWidth = 3;
          cx.lineCap = "round";
          cx.lineJoin = "round";
          function stroke(points: readonly Point[]) {
            if (!points.length) return;
            cx.beginPath();
            cx.moveTo(points[0]!.x, points[0]!.y);
            for (const p of points) cx.lineTo(p.x, p.y);
            cx.stroke();
          }
          for (const path of props.strokes ?? []) stroke(path.points);
          stroke(ink());
        }} />
      </If>
      <Each of={props.pins ?? []} key={pin => pin.id}>
        {pin =>
          <View class="absolute size-8 items-center justify-center rounded-full rounded-bl-sm bg-primary shadow-sm"
            testID={props.testID + "-marker-" + pin().id} role="button" accessible accessibilityLabel={pin().label}
            hitSlop={6} onPress={() => props.onPin?.(pin().id)}
            style={{left: camera().x + pin().x * camera().zoom, top: camera().y + pin().y * camera().zoom - 32,
              transform: [{translateX: pan.x}, {translateY: pan.y}]}}>
            <Icon name="message-circle" class="text-primary-foreground" size={16} />
          </View>}
      </Each>
      <Each of={props.cursors ?? []} key={cursor => cursor.id}>
        {cursor =>
          <View class="absolute items-start" style={{pointerEvents: "none",
            left: camera().x + cursor().x * camera().zoom, top: camera().y + cursor().y * camera().zoom,
            transform: [{translateX: pan.x}, {translateY: pan.y}]}}>
            <Icon name="mouse-pointer-2" size={20} class="text-primary" />
            <View class="ml-4 -mt-1 rounded-lg rounded-tl-sm bg-primary px-2 py-1 shadow-sm">
              <Text class="text-xs font-semibold text-primary-foreground">{cursor().name}</Text>
            </View>
          </View>
        }
      </Each>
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
        <ZoomBar testID={props.testID} zoom={camera().zoom} labels={props.labels} onZoom={zoomBy} onFit={fit} />
      </View>
    </View>
  );
}
