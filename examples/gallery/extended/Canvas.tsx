import { signal, View } from "nsh";
import { DevText as Text, type BoardControls, type BoardPin } from "dev-ui";
import * as E from "dev-ui/extended";
import { Chip } from "../../../src/parts.tsx";
import { Sample } from "../Sample.tsx";
import { lang, t } from "../language.ts";

const labels: E.AutomationLabels = {
  select: t("Select step"), pan: t("Pan canvas"), comment: t("Pin a comment"), run: t("Run sample"), stop: t("Stop sample"),
  fit: t("Fit steps"), zoomIn: t("Zoom in"), zoomOut: t("Zoom out"),
  add: t("Add step"), search: t("Search step types"), empty: t("No matching steps"), limit: t("Step limit reached"), close: t("Close catalog"),
};
const initial: E.AutomationGraph = {
  nodes: [
    {id: "a", title: t("Review opened"), caption: t("Pull request"), state: "completed", icon: "git-pull-request", x: 0, y: 0, narrow: {x: 0, y: 0}},
    {id: "b", title: t("Read files"), caption: t("Changed paths"), state: "queued", icon: "files", x: 248, y: 0, narrow: {x: 0, y: 110}},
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
          nodes={nodes().map(n => n.id === "b" && running() ? {...n, state: "working", caption: t("Reading…")} : n)}
          edges={initial.edges.map(e => ({...e, active: running()}))} selected={selected()} onSelect={selected.set}
          onMove={(id, point, narrow) => nodes.set(nodes().map(n => n.id !== id ? n : narrow ? {...n, narrow: point} : {...n, ...point}))}
          comments={pins()} onPin={id => pin.set(id)} onComment={point => {
            const id = String(pins().length + 1);
            pins.set([...pins(), {...point, id, label: (lang === "zh" ? "评论 " : "Comment ") + id}]);
            pin.set(id);
          }} />
        <View class="flex-row flex-wrap gap-2">
          <Chip label={t("Actual size")} icon="maximize-2" onPress={() => api?.zoomTo(1)} />
          <Chip label={t("Pan right")} icon="arrow-right" onPress={() => api?.panBy({x: 40, y: 0})} />
          <If when={pin()}><Chip label={(lang === "zh" ? "评论 " : "Comment ") + pin()} icon="message-circle" onPress={() => pin.set("")} /></If>
        </View>
        <If when={pin()}><Text class="text-sm text-muted-foreground">{t("Review this connection.")}</Text></If>
      </Sample>
      <Sample title="AutomationCanvas">
        <E.AutomationCanvas name={t("Review workflow")} testID="automation" labels={labels} maxNodes={4}
          graph={graph()} onChange={graph.set} selection={ids()} onSelect={ids.set}
          createID={() => "step" + (++count)} catalog={[
            {id: "note", label: t("Add summary"), icon: "file-text", field: t("Summary text"), detail: t("Write a note")},
            {id: "test", label: t("Check build"), icon: "flask-conical", field: t("Test group"), detail: t("Choose a group")},
          ]} running={executing()} onRun={data => {
            executing.set(true);
            result.set(lang === "zh" ? "正在运行 " + data.nodes.length + " 个步骤 · " + data.edges.length + " 条连线"
              : "Running " + data.nodes.length + " steps · " + data.edges.length + " links");
          }} onStop={() => { executing.set(false); result.set(t("Run stopped")); }} />
        <If when={result()}><Text class="text-sm text-muted-foreground">{result()}</Text></If>
      </Sample>
    </View>
  );
}
