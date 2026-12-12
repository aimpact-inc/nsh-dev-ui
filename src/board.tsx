import { effect, untracked, Canvas, colorScheme, createAnimatedValue, signal, Text, View, type Point } from "nsh";
import { Button } from "nsh/base";
import type { RunState } from "./activity.tsx";

export interface BoardNode extends Point {
  id: string;
  title: string;
  caption: string;
  /** Override the spoken label when the visual caption is abbreviated. */
  accessibilityLabel?: string;
}
export interface WorkflowNode extends BoardNode {
  state: RunState;
}
export interface StickyNote extends BoardNode {
  color: "lemon" | "lilac" | "mint" | "sky";
}
export interface Connection {
  from: string;
  to: string;
}
export interface BoardProps<T extends BoardNode> {
  nodes: readonly T[];
  edges: readonly Connection[];
  selected?: string;
  onSelect: (id: string) => void;
  /** Omitting onMove keeps nodes fixed while the viewport remains interactive. */
  onMove?: (id: string, position: Point) => void;
  testID: string;
  /** Fit the viewport when the host changes the visible graph, e.g. on filtering. */
  fitKey?: string;
  labels: { zoomIn: string; zoomOut: string; fit: string };
}

const noteColors = { lemon: "#fff0a8", lilac: "#e2d6ff", mint: "#bdeed9", sky: "#c8e5ff" };
const badges = {
  completed: ["✓", "bg-success"], working: ["◐", "bg-primary"], waiting: ["◇", "bg-warning"],
  failed: ["!", "bg-destructive"], queued: ["○", "bg-muted-foreground"],
} as const;
type Item = WorkflowNode | StickyNote;
const widthOf = (item: Item) => "color" in item ? 156 : 188;
const heightOf = (item: Item) => "color" in item ? 138 : 78;
const motion = () => ({ x: createAnimatedValue(0), y: createAnimatedValue(0) });

export function Workflow(props: BoardProps<WorkflowNode>) {
  return <Board {...props} />;
}
export function Whiteboard(props: BoardProps<StickyNote>) {
  return <Board {...props} />;
}

function Board(props: BoardProps<Item>) {
  const size = signal({ width: 0, height: 0 });
  const camera = signal({ x: 0, y: 0, zoom: 1 });
  const pan = motion();
  // Both edge endpoints and node transforms follow the same native pan values.
  const offsets = new Map<string, ReturnType<typeof motion>>();
  const offset = (id: string) => {
    if (!offsets.has(id)) offsets.set(id, motion());
    return offsets.get(id)!;
  };
  function fit() {
    const { width, height } = size();
    if (!props.nodes.length || width < 1 || height < 1) return;
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const node of props.nodes) {
      left = Math.min(left, node.x);
      top = Math.min(top, node.y);
      right = Math.max(right, node.x + widthOf(node));
      bottom = Math.max(bottom, node.y + heightOf(node));
    }
    const zoom = Math.max(0.25, Math.min(1.25, (width - 48) / (right - left), (height - 96) / (bottom - top)));
    camera.set({ x: (width - (left + right) * zoom) / 2, y: (height - 48 - (top + bottom) * zoom) / 2, zoom });
  }
  effect(() => {
    void props.fitKey;
    untracked(fit);
  });
  function zoomBy(factor: number, anchor = { x: size().width / 2, y: size().height / 2 }) {
    const old = camera();
    const zoom = Math.max(0.25, Math.min(2, old.zoom * factor));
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
  function reset(v: ReturnType<typeof motion>) {
    v.x.set(0);
    v.y.set(0);
  }
  return (
    <View class="flex-1 overflow-hidden bg-background" testID={props.testID}
      onLayout={({ bounds }) => {
        if (!bounds.size.width || !bounds.size.height) return;
        if (bounds.size.width === size().width && bounds.size.height === size().height) return;
        size.set(bounds.size);
        fit();
      }}
      onWheel={e => zoomBy(Math.exp(-e.delta.y * (e.deltaMode === "lines" ? 0.12 : 0.003)), e.position)}
      onPinch={e => zoomBy(1 + e.delta, e.position)}>
      <Canvas class="absolute inset-0" pan={pan} testID={props.testID + "-surface"}
        onPanEnd={e => { if (!e.cancelled) translate(e.translation); reset(pan); }}
        draw={(cx, size) => {
          const { x, y, zoom } = camera();
          const dark = colorScheme() === "dark";
          const pitch = Math.max(14, 22 * zoom);
          cx.fillStyle = dark ? "#34384a" : "#d4d8e4";
          for (let i = x % pitch; i < size.width; i += pitch) {
            for (let j = y % pitch; j < size.height; j += pitch) cx.fillRect(i, j, 1.6, 1.6);
          }
          const nodes = new Map(props.nodes.map(n => [n.id, n]));
          for (const id of offsets.keys()) if (!nodes.has(id)) offsets.delete(id);
          for (const { from, to } of props.edges) {
            const a = nodes.get(from), b = nodes.get(to);
            if (!a || !b) continue;
            const direction = b.x >= a.x ? 1 : -1;
            const ax = pan.x.add(offset(from).x).add(x + (a.x + (direction > 0 ? widthOf(a) : 0)) * zoom);
            const bx = pan.x.add(offset(to).x).add(x + (b.x + (direction > 0 ? 0 : widthOf(b))) * zoom);
            const ay = pan.y.add(offset(from).y).add(y + (a.y + heightOf(a) / 2) * zoom);
            const by = pan.y.add(offset(to).y).add(y + (b.y + heightOf(b) / 2) * zoom);
            const mid = ax.add(bx).mul(0.5);
            const active = from === props.selected || to === props.selected;
            cx.strokeStyle = active ? (dark ? "#b3a4ff" : "#6652db") : (dark ? "#737c94" : "#9ea7bb");
            cx.lineWidth = active ? 2.5 : 1.6;
            cx.beginPath();
            cx.moveTo(ax, ay);
            cx.bezierCurveTo(mid, ay, mid, by, bx, by);
            cx.moveTo(bx.sub(7 * direction), by.sub(4));
            cx.lineTo(bx, by);
            cx.lineTo(bx.sub(7 * direction), by.add(4));
            cx.stroke();
          }
        }} />
      <Each of={props.nodes} key={node => node.id}>
        {node => {
          const drag = offset(node().id);
          const selected = () => node().id === props.selected;
          const note = () => {
            const item = node();
            return "color" in item ? item : undefined;
          };
          const badge = () => {
            const item = node();
            return badges["state" in item ? item.state : "queued"];
          };
          return (
            <View role="button" accessible accessibilityLabel={node().accessibilityLabel ?? node().title + ", " + node().caption}
              accessibilityState={{ selected: selected() }} testID={props.testID + "-node-" + node().id}
              pan={props.onMove ? drag : undefined}
              onPanEnd={e => {
                if (!e.cancelled) props.onMove?.(node().id, {
                  x: node().x + e.translation.x / camera().zoom,
                  y: node().y + e.translation.y / camera().zoom,
                });
                reset(drag);
              }}
              onPress={() => props.onSelect(node().id)}
              class={`absolute justify-center gap-1 rounded-xl bg-card px-3 shadow-sm focus-visible:ring-2 ${selected() ? "border-2 border-primary" : "border border-border"}`}
              style={{
                width: widthOf(node()), height: heightOf(node()),
                left: camera().x + node().x * camera().zoom + widthOf(node()) * (camera().zoom - 1) / 2,
                top: camera().y + node().y * camera().zoom + heightOf(node()) * (camera().zoom - 1) / 2,
                transform: [{ translateX: pan.x.add(drag.x) }, { translateY: pan.y.add(drag.y) }, { scale: camera().zoom }],
                ...(note() ? { backgroundColor: noteColors[note()!.color] } : {}),
              }}>
              <If when={note()} else={
                <View class="flex-row items-center gap-2">
                  <View class={`size-7 items-center justify-center rounded-lg ${badge()[1]}`}>
                    <Text class="text-sm font-bold text-white">{badge()[0]}</Text>
                  </View>
                  <View class="flex-1 gap-1">
                    <Text class="text-sm font-semibold text-foreground line-clamp-2">{node().title}</Text>
                    <Text class="text-xs text-muted-foreground line-clamp-1">{node().caption}</Text>
                  </View>
                </View>
              }>
                <View class="flex-1 justify-between py-4">
                  <Text class="text-base font-medium text-slate-900 line-clamp-4">{node().title}</Text>
                  <Text class="text-xs text-slate-700 line-clamp-1">{node().caption}</Text>
                </View>
              </If>
            </View>
          );
        }}
      </Each>
      <View class="absolute bottom-3 right-3 flex-row items-center rounded-xl border border-border bg-card shadow-sm">
        <Button testID={props.testID + "-out"} accessibilityLabel={props.labels.zoomOut} class="size-11 items-center justify-center" onPress={() => zoomBy(0.8)}>
          <Text class="text-lg text-foreground">−</Text>
        </Button>
        <Text testID={props.testID + "-zoom"} class="w-12 text-center text-xs tabular-nums text-foreground">{Math.round(camera().zoom * 100)}%</Text>
        <Button testID={props.testID + "-in"} accessibilityLabel={props.labels.zoomIn} class="size-11 items-center justify-center" onPress={() => zoomBy(1.25)}>
          <Text class="text-lg text-foreground">+</Text>
        </Button>
        <Button testID={props.testID + "-fit"} class="h-11 justify-center border-l border-border px-3" onPress={fit}>
          <Text class="text-xs font-semibold text-foreground">{props.labels.fit}</Text>
        </Button>
      </View>
    </View>
  );
}
