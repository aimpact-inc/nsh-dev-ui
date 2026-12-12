import { colorScheme, mount, Scroll, setColorScheme, signal, Text, View, windowSize, type Point } from "nsh";
import { Library } from "./Library.tsx";
import { Button, Input } from "nsh/base";
import {
  AgentAvatar, CodeBlock, ContextMeter, DiffViewer, FileChange, LiveAnswer, PermissionGate,
  PlanReview, RunCost, StatusPill, StepTimeline, ToolCall, Whiteboard, Workflow,
  type Connection, type StickyNote, type WorkflowNode,
} from "dev-ui";

const labels = { fit: "Fit", zoomIn: "Zoom in", zoomOut: "Zoom out" };
const steps: WorkflowNode[] = [
  { id: "start", title: "Pull request", caption: "Opened · #128", state: "completed", x: 0, y: 115 },
  { id: "scan", title: "Review changes", caption: "Ada · 3 files", state: "completed", x: 242, y: 115 },
  { id: "check", title: "Run tests", caption: "32 passed", state: "completed", x: 484, y: 0 },
  { id: "gate", title: "Approve patch", caption: "Needs review", state: "waiting", x: 484, y: 230 },
  { id: "send", title: "Post review", caption: "Queued", state: "queued", x: 726, y: 115 },
];
const links = [
  { from: "start", to: "scan" }, { from: "scan", to: "check" }, { from: "scan", to: "gate" },
  { from: "check", to: "send" }, { from: "gate", to: "send" },
];
const initial = {
  nodes: [
    { id: "one", title: "Show the smallest useful diff", caption: "01   /   Scope", color: "lemon", x: 0, y: 93 },
    { id: "two", title: "Find a reviewer by file owner", caption: "02   /   Routing", color: "mint", x: 222, y: 0 },
    { id: "three", title: "Keep the final call human", caption: "03   /   Review", color: "lilac", x: 222, y: 186 },
    { id: "four", title: "Reply in the pull request", caption: "04   /   Delivery", color: "sky", x: 444, y: 93 },
  ] as StickyNote[],
  edges: [{ from: "one", to: "two" }, { from: "two", to: "four" }, { from: "one", to: "three" }] as Connection[],
};
type Sheet = typeof initial;

function Action(p: { id: string; text: string; onPress: () => void; disabled?: boolean; active?: boolean }) {
  return (
    <Button testID={p.id} onPress={p.onPress} disabled={p.disabled} selected={p.active}
      class={`min-h-11 justify-center rounded-lg px-3 hover:bg-muted focus-visible:ring-2 disabled:opacity-40 ${p.active ? "bg-muted" : ""}`}>
      <Text class={p.active ? "text-sm font-semibold text-primary" : "text-sm font-medium text-muted-foreground"}>{p.text}</Text>
    </Button>
  );
}

function FlowDemo() {
  const nodes = signal(steps);
  const selected = signal("gate");
  const current = () => nodes().find(n => n.id === selected())!;
  const outcome = signal<"pending" | "approved" | "rejected">("pending");
  function decide(approved: boolean) {
    outcome.set(approved ? "approved" : "rejected");
    nodes.set(nodes().map(n => {
      if (n.id === "gate") return { ...n, state: approved ? "completed" : "failed", caption: approved ? "Approved" : "Rejected" };
      if (n.id === "send") return { ...n, state: approved ? "completed" : "queued", caption: approved ? "Posted" : "Skipped" };
      return n;
    }));
  }
  const before = "const limit = 10;\nreturn items.slice(0, limit);";
  const after = before.replace("10", "25");
  return (
    <View class={windowSize().width >= 900 ? "flex-1 flex-row" : "flex-1"}>
      <View class="flex-1">
        <Workflow testID="flow" labels={labels} nodes={nodes()} edges={links} selected={selected()}
          onSelect={id => selected.set(id)}
          onMove={(id, point) => nodes.set(nodes().map(n => n.id === id ? { ...n, ...point } : n))} />
      </View>
      <Scroll class={windowSize().width >= 900 ? "w-96 border-l border-border bg-card" : "flex-1 border-t border-border bg-card"}>
        <View class="gap-5 p-5">
          <View class="flex-row items-center gap-3">
            <AgentAvatar initials="A" name="Ada" />
            <View class="flex-1 gap-1">
              <Text class="text-xs text-muted-foreground">Ada   /   Run 128</Text>
              <Text testID="inspector" class="text-lg font-semibold text-foreground">{current().title}</Text>
            </View>
            <StatusPill label={current().caption} state={current().state} />
          </View>
          <If when={selected() === "gate"}>
            <LiveAnswer markdown="Raise the preview limit to **25 items** so reviewers can see the entire first page." streaming={false} />
            <FileChange path="src/preview.ts" added={1} removed={1} />
            <DiffViewer height={84} testID="diff" before={before} after={after} language="typescript" />
            <If when={outcome() === "pending"}>
              <PermissionGate testID="decision" title="Apply this change?" description="Only src/preview.ts will change in this demo."
                approveLabel="Approve" rejectLabel="Reject" busy={false} onApprove={() => decide(true)} onReject={() => decide(false)} />
            </If>
          </If>
          <If when={selected() === "start"}>
            <PlanReview title="Review plan" items={[
              { id: "scope", title: "Inspect changed files", done: true },
              { id: "tests", title: "Run preview tests", done: true },
              { id: "publish", title: "Publish review", done: outcome() === "approved" },
            ]} />
          </If>
          <If when={selected() === "scan"}>
            <CodeBlock language="typescript" code={after} />
          </If>
          <If when={selected() === "check"}>
            <ToolCall testID="tests" name="Test" input="preview.test.ts" output="32 tests passed in 1.2 s" status={{ state: "completed", label: "Passed" }} />
          </If>
          <If when={selected() === "send"}>
            <Text class="text-sm text-foreground">{outcome() === "pending" ? "Waiting for approval." :
              outcome() === "approved" ? "Posted the review on #128." : "Review cancelled."}</Text>
          </If>
          <View class="gap-3 border-t border-border pt-4">
            <Text class="text-sm font-semibold text-foreground">Run history</Text>
            <StepTimeline label="Run history" steps={nodes().map(n => ({
              id: n.id, title: n.title, status: { state: n.state, label: n.caption }, detail: n.caption,
            }))} />
            <ContextMeter label="Context" used={8192} limit={32000} />
            <RunCost label="Run cost" detail="USD" amount="$0.032" />
          </View>
        </View>
      </Scroll>
    </View>
  );
}

function BoardDemo() {
  const sheet = signal(initial);
  const undo = signal<Sheet[]>([]);
  const redo = signal<Sheet[]>([]);
  const selected = signal("one");
  const draft = signal("");
  const connecting = signal(false);
  let next = 0;
  function commit(value: Sheet) {
    undo.set([...undo().slice(-49), sheet()]);
    sheet.set(value);
    redo.set([]);
    connecting.set(false);
  }
  function restore(back: boolean) {
    const source = back ? undo : redo;
    const target = back ? redo : undo;
    const value = source().at(-1);
    if (!value) return;
    target.set([...target(), sheet()]);
    source.set(source().slice(0, -1));
    sheet.set(value);
    if (!value.nodes.some(n => n.id === selected())) selected.set(value.nodes[0]?.id ?? "");
    connecting.set(false);
    draft.set("");
  }
  function move(id: string, position: Point) {
    commit({ ...sheet(), nodes: sheet().nodes.map(n => n.id === id ? { ...n, ...position } : n) });
  }
  function select(id: string) {
    const from = selected();
    if (connecting() && from !== id && !sheet().edges.some(e => e.from === from && e.to === id)) {
      commit({ ...sheet(), edges: [...sheet().edges, { from, to: id }] });
    }
    connecting.set(false);
    selected.set(id);
    draft.set("");
  }
  function removeSelected() {
    const nodes = sheet().nodes.filter(n => n.id !== selected());
    if (!nodes.length) return;
    const edges = sheet().edges.filter(e => e.from !== selected() && e.to !== selected());
    commit({ nodes, edges });
    selected.set(nodes[0]!.id);
    draft.set("");
  }
  const palette = ["lemon", "lilac", "mint", "sky"] as const;
  function recolor() {
    const nodes = sheet().nodes.map(n => n.id === selected()
      ? { ...n, color: palette[(palette.indexOf(n.color) + 1) % palette.length]! }
      : n);
    commit({ ...sheet(), nodes });
  }
  function save(add: boolean) {
    const title = draft().trim();
    if (!title) return;
    if (add) {
      const id = "note-" + ++next;
      const note: StickyNote = { id, title, caption: "New idea", x: 80 + next % 5 * 32, y: 50 + next % 4 * 35, color: "lemon" };
      commit({ ...sheet(), nodes: [...sheet().nodes, note] });
      selected.set(id);
    } else {
      commit({ ...sheet(), nodes: sheet().nodes.map(n => n.id === selected() ? { ...n, title } : n) });
    }
    draft.set("");
  }
  return (
    <View class="flex-1">
      <View class="flex-row flex-wrap items-center gap-1 border-b border-border bg-card px-3 py-2">
        <Input testID="note-text" class="min-h-11 w-44 rounded-lg bg-muted px-3 text-sm text-foreground" value={draft()}
          onChange={e => draft.set(e.value)} placeholder="Write a note…" />
        <Action id="add" text="+ Note" disabled={!draft().trim()} onPress={() => save(true)} />
        <Action id="edit" text="Replace" disabled={!draft().trim()} onPress={() => save(false)} />
        <Action id="color" text="Color" onPress={recolor} />
        <Action id="delete" text="Delete" disabled={sheet().nodes.length <= 1} onPress={removeSelected} />
        <Action id="connect" text={connecting() ? "Pick target…" : "Connect"} active={connecting()} onPress={() => connecting.set(!connecting())} />
        <Action id="undo" text="Undo" disabled={!undo().length} onPress={() => restore(true)} />
        <Action id="redo" text="Redo" disabled={!redo().length} onPress={() => restore(false)} />
      </View>
      <Whiteboard testID="board" labels={labels} nodes={sheet().nodes} edges={sheet().edges}
        selected={selected()} onSelect={select} onMove={move} />
    </View>
  );
}

function App() {
  const page = signal("flow");
  return (
    <View class="flex-1 bg-background">
      <View class="flex-row flex-wrap items-center justify-between gap-1 border-b border-border bg-card px-3 py-2">
        <If when={windowSize().width > 550}>
          <View class="flex-row items-center gap-3">
            <View class="size-8 items-center justify-center rounded-lg bg-primary">
              <Text class="font-mono text-sm font-bold text-primary-foreground">/&gt;</Text>
            </View>
            <Text class="text-base font-semibold text-foreground">Dev UI</Text>
            <Text class="text-sm text-muted-foreground">Review assistant</Text>
          </View>
        </If>
        <View class="flex-row items-center gap-1">
          <Action id="workflow" text="Workflow" active={page() === "flow"} onPress={() => page.set("flow")} />
          <Action id="library" text="Library" active={page() === "library"} onPress={() => page.set("library")} />
          <Action id="whiteboard" text="Whiteboard" active={page() === "board"} onPress={() => page.set("board")} />
        </View>
        <Action id="theme" text={colorScheme() === "dark" ? "Light" : "Dark"}
          onPress={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")} />
      </View>
      <If when={page() === "library"}><Library /></If>
      <View class={page() === "flow" ? "flex-1" : "hidden"}><FlowDemo /></View>
      <View class={page() === "board" ? "flex-1" : "hidden"}><BoardDemo /></View>
    </View>
  );
}
mount(App);
