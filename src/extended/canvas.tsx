import { computed, signal, View, type Point } from "nsh";
import { Workflow, type BoardControls, type BoardPin, type BoardViewport, type Connection, type WorkflowNode } from "../board.tsx";
import { Chip, IconButton, Row, type Option } from "../parts.tsx";
import { Input, Text } from "nsh-design/typography";
import { Buttons } from "./controls.tsx";

export type CanvasTool = "select" | "pan" | "comment";
export interface CanvasLabels {
  select: string; pan: string; comment: string; run: string; stop: string;
  zoomIn: string; zoomOut: string; fit: string;
}
export interface CanvasNode extends WorkflowNode { narrow?: Point }
export interface CanvasData { nodes: readonly CanvasNode[]; edges: readonly Connection[] }
export interface CanvasToolbarProps extends CanvasData {
  testID: string; height?: number; labels: CanvasLabels; selected?: string; selection?: readonly string[];
  running: boolean; onRun: () => void | Promise<void>; onStop: () => void;
  onSelect: (id: string, extend?: boolean) => void; onMove?: (id: string, point: Point, narrow: boolean) => void;
  fitKey?: string | BoardViewport; controls?: (api: BoardControls | null) => void;
  onViewportChange?: (viewport: BoardViewport) => void; tool?: CanvasTool; onTool?: (tool: CanvasTool) => void;
  comments?: readonly BoardPin[]; onComment?: (position: Point) => void; onPin?: (id: string) => void;
}
export function CanvasToolbar(p: CanvasToolbarProps) {
  const compact = signal(false);
  const active = signal<CanvasTool>("select");
  const tool = () => p.tool ?? active();
  function select(next: CanvasTool) { active.set(next); p.onTool?.(next); }
  function comment(position: Point) {
    p.onComment?.(position);
    select("select");
  }
  const nodes = computed(() => p.nodes.map(node => compact() && node.narrow ?
    {...node, ...node.narrow, compact: true} : node));
  const frame = () => typeof p.fitKey === "object" ? p.fitKey :
    JSON.stringify([compact(), p.fitKey ?? p.nodes.map(node => node.id)]);
  return (
    <View class="gap-2">
      <View role="toolbar" class="flex-row flex-wrap items-center justify-between gap-2">
        <View class="flex-row items-center gap-1">
          <IconButton icon="mouse-pointer-2" label={p.labels.select} active={tool() === "select"} onPress={() => select("select")} />
          <IconButton icon="hand" label={p.labels.pan} active={tool() === "pan"} onPress={() => select("pan")} />
          <If when={p.onComment}>
            <IconButton icon="message-square" label={p.labels.comment} active={tool() === "comment"} onPress={() => select("comment")} />
          </If>
        </View>
        <Buttons actions={p.running ?
          [{id: "stop", variant: "danger", label: p.labels.stop, icon: "circle-stop", run: p.onStop}] :
          [{id: "run", variant: "primary", label: p.labels.run, icon: "play", disabled: !p.nodes.length, run: p.onRun}]} />
      </View>
      <View class="overflow-hidden rounded-xl border border-border" style={{height: p.height ?? 336}}
        onLayout={e => compact.set(e.bounds.size.width > 0 && e.bounds.size.width < 440)}>
        <Workflow testID={p.testID} nodes={nodes()} edges={p.edges} selected={p.selected} selection={p.selection}
          onSelect={p.onSelect} labels={p.labels} fitKey={frame()} controls={p.controls} onViewportChange={p.onViewportChange}
          onMove={tool() === "select" && p.onMove ? (id, point) => p.onMove?.(id, point, compact()) : undefined}
          surfaceOnly={tool() !== "select"} pins={p.comments} onPin={p.onPin}
          onSurfacePress={tool() === "comment" ? comment : undefined} />
      </View>
    </View>
  );
}

export interface AutomationStep extends Option { field?: string; initial?: string }
export interface AutomationNode extends CanvasNode { field?: string; value?: string }
export interface AutomationGraph { nodes: readonly AutomationNode[]; edges: readonly Connection[] }
export interface AutomationLabels extends CanvasLabels { add: string; search: string; empty: string; limit: string; close: string }

/** Append after the selected source, avoiding occupied slots in both layouts. */
export function appendStep(graph: AutomationGraph, step: AutomationStep, source: string | undefined, id: string): AutomationGraph {
  const parent = graph.nodes.find(n => n.id === source);
  if (!id || graph.nodes.some(n => n.id === id) || step.disabled || (source && !parent)) return graph;
  const x = parent ? parent.x + 248 : 0;
  let y = parent?.y ?? 0;
  while (graph.nodes.some(n => Math.abs(n.x - x) < 210 && Math.abs(n.y - y) < 98)) y += 124;
  const bottom = graph.nodes.reduce((end, n) => Math.max(end, (n.narrow ?? n).y + 104), 0);
  const next: AutomationNode = {
    id, title: step.label, icon: step.icon, field: step.field, value: step.initial,
    caption: step.initial ?? step.detail ?? "", state: "queued", x, y, narrow: {x: 0, y: bottom},
  };
  return {nodes: [...graph.nodes, next], edges: parent ? [...graph.edges, {from: parent.id, to: id}] : graph.edges};
}

export function AutomationCanvas(p: {
  name: string; graph: AutomationGraph; catalog: readonly AutomationStep[];
  selection: readonly string[]; onSelect: (ids: string[]) => void; onChange: (graph: AutomationGraph) => void;
  labels: AutomationLabels; testID: string; maxNodes?: number; createID: () => string;
  running: boolean; onRun: (graph: AutomationGraph) => void | Promise<void>; onStop: () => void;
}) {
  const picking = signal(false);
  const query = signal("");
  const current = () => p.graph.nodes.find(n => n.id === p.selection[0]);
  const atLimit = () => p.graph.nodes.length >= (p.maxNodes ?? Infinity);
  const options = computed(() => p.catalog.filter(o =>
    (o.label + " " + (o.detail ?? "")).toLowerCase().includes(query().trim().toLowerCase())));
  function add(option: AutomationStep) {
    if (p.running || option.disabled || atLimit()) return;
    const id = p.createID();
    const next = appendStep(p.graph, option, current()?.id, id);
    if (next === p.graph) return;
    p.onChange(next);
    p.onSelect([id]);
    picking.set(false); query.set("");
  }
  function select(id: string, extend?: boolean) {
    p.onSelect(!extend ? [id] : p.selection.includes(id) ? p.selection.filter(v => v !== id) : [...p.selection, id]);
  }
  function move(id: string, target: Point, narrow: boolean) {
    const origin = p.graph.nodes.find(n => n.id === id);
    if (!origin || p.running) return;
    const position = (n: AutomationNode) => narrow && n.narrow ? n.narrow : n;
    const start = position(origin);
    p.onChange({...p.graph, nodes: p.graph.nodes.map(n => {
      if (n.id !== id && (!p.selection.includes(id) || !p.selection.includes(n.id))) return n;
      const q = position(n);
      const point = {x: q.x + target.x - start.x, y: q.y + target.y - start.y};
      return narrow ? {...n, narrow: point} : {...n, ...point};
    })});
  }
  return (
    <View class="gap-2">
      <Row title={p.name} icon="workflow">
        <Chip label={atLimit() ? p.labels.limit : picking() ? p.labels.close : p.labels.add}
          icon={picking() ? "x" : "plus"} disabled={atLimit() || p.running} expanded={picking()}
          onPress={() => { picking.set(!picking()); query.set(""); }} />
      </Row>
      <If when={picking() && !atLimit() && !p.running}>
        <Input class="h-11 rounded-lg bg-muted px-3 text-sm text-foreground" placeholder={p.labels.search}
          accessibilityLabel={p.labels.search} value={query()} onChange={e => query.set(e.value)}
          onSubmit={() => { const first = options().find(o => !o.disabled); if (first) add(first); }} />
        <View class="flex-row flex-wrap gap-2">
          <Each of={options()} key={s => s.id}>{s => <Chip label={s().label} detail={s().detail} icon={s().icon}
            disabled={s().disabled} onPress={() => add(s())} />}</Each>
          <If when={!options().length}><Text class="text-sm text-muted-foreground">{p.labels.empty}</Text></If>
        </View>
      </If>
      <CanvasToolbar testID={p.testID} labels={p.labels} nodes={p.graph.nodes} edges={p.graph.edges}
        selected={current()?.id} selection={p.selection} onSelect={select} onMove={p.running ? undefined : move}
        running={p.running} onRun={() => p.onRun(p.graph)} onStop={p.onStop} />
      <If when={current()?.field}>{field =>
        <View class="gap-2">
          <Text class="text-sm font-medium text-foreground">{field()}</Text>
          <Input value={current()?.value ?? ""} placeholder={field()} accessibilityLabel={field()} disabled={p.running}
            class="h-11 rounded-lg border border-border px-3 text-sm text-foreground"
            onChange={e => p.onChange({...p.graph, nodes: p.graph.nodes.map(n => n.id === current()?.id ?
              {...n, value: e.value, caption: e.value || field()} : n)})} />
        </View>}
      </If>
    </View>
  );
}
