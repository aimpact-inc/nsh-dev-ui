import { signal, View } from "nsh";
import { DevText as Text, type BoardControls, type BoardPin } from "dev-ui";
import * as E from "dev-ui/extended";
import { Chip } from "../../../src/parts.tsx";
import { Sample } from "../Sample.tsx";

const labels: E.AutomationLabels = {
  select: "Select step", pan: "Pan canvas", comment: "Pin a comment", run: "Run sample", stop: "Stop sample",
  fit: "Fit steps", zoomIn: "Zoom in", zoomOut: "Zoom out",
  add: "Add step", search: "Search step types", empty: "No matching steps", limit: "Step limit reached", close: "Close catalog",
};
const initial: E.AutomationGraph = {
  nodes: [
    {id: "a", title: "Review opened", caption: "Pull request", state: "completed", icon: "git-pull-request", x: 0, y: 0, narrow: {x: 0, y: 0}},
    {id: "b", title: "Read files", caption: "Changed paths", state: "queued", icon: "files", x: 248, y: 0, narrow: {x: 0, y: 110}},
  ], edges: [{from: "a", to: "b"}],
};

export function CanvasSamples() {
  const running = signal(false);
  const nodes = signal(initial.nodes);
  const selected = signal("a");
  const pins = signal<BoardPin[]>([]);
  const pin = signal("");
  const graph = signal(initial);
  const ids = signal(["b"]);
  const result = signal("");
  const executing = signal(false);
  let api: BoardControls | null = null;
  let count = 0;
  return (
    <View class="gap-4">
      <Sample title="CanvasToolbar">
        <E.CanvasToolbar testID="tools" labels={labels} controls={handle => { api = handle; }}
          running={running()} onRun={() => running.set(true)} onStop={() => running.set(false)}
          nodes={nodes().map(n => n.id === "b" && running() ? {...n, state: "working", caption: "Reading…"} : n)}
          edges={initial.edges.map(e => ({...e, active: running()}))} selected={selected()} onSelect={selected.set}
          onMove={(id, point, narrow) => nodes.set(nodes().map(n => n.id !== id ? n : narrow ? {...n, narrow: point} : {...n, ...point}))}
          comments={pins()} onPin={id => pin.set(id)} onComment={point => {
            const id = String(pins().length + 1);
            pins.set([...pins(), {...point, id, label: "Comment " + id}]);
            pin.set(id);
          }} />
        <View class="flex-row flex-wrap gap-2">
          <Chip label="Actual size" icon="maximize-2" onPress={() => api?.zoomTo(1)} />
          <Chip label="Pan right" icon="arrow-right" onPress={() => api?.panBy({x: 40, y: 0})} />
          <If when={pin()}><Chip label={"Comment " + pin()} icon="message-circle" onPress={() => pin.set("")} /></If>
        </View>
        <If when={pin()}><Text class="text-sm text-muted-foreground">Review this connection.</Text></If>
      </Sample>
      <Sample title="AutomationCanvas">
        <E.AutomationCanvas name="Review workflow" testID="automation" labels={labels} maxNodes={4}
          graph={graph()} onChange={graph.set} selection={ids()} onSelect={ids.set}
          createID={() => "step" + (++count)} catalog={[
            {id: "note", label: "Add summary", icon: "file-text", field: "Summary text", detail: "Write a note"},
            {id: "test", label: "Check build", icon: "flask-conical", field: "Test group", detail: "Choose a group"},
          ]} running={executing()} onRun={data => {
            executing.set(true); result.set("Running " + data.nodes.length + " steps · " + data.edges.length + " links");
          }} onStop={() => { executing.set(false); result.set("Run stopped"); }} />
        <If when={result()}><Text class="text-sm text-muted-foreground">{result()}</Text></If>
      </Sample>
    </View>
  );
}
