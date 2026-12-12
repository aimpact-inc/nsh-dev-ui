import { Text, Input } from "./typography.tsx";
import { cleanup, effect, reduceMotion, Scroll, signal, View, windowSize, type Point } from "nsh";
import { Button } from "nsh/base";
import { Icon, type IconName } from "./icons.tsx";
import { IconButton } from "./parts.tsx";
import {
  Comments, ToolRail, RunDrawer, type Comment, type Stroke, AgentAvatar, CodeBlock, ContextMeter, DiffViewer, FileChange, LiveAnswer, PermissionGate,
  PlanReview, RunCost, StatusPill, StepTimeline, ToolCall, Whiteboard, Workflow,
  type Connection, type StickyNote, type WorkflowNode,
} from "./index.ts";

const labels = { fit: "Fit", zoomIn: "Zoom in", zoomOut: "Zoom out" };
const steps: WorkflowNode[] = [
  { id: "start", icon: "git-pull-request", title: "Pull request", caption: "Opened · #128", state: "completed", x: 0, y: 115 },
  { id: "scan", icon: "file-diff", title: "Review changes", caption: "Ada · 3 files", state: "completed", x: 242, y: 115 },
  { id: "check", icon: "flask-conical", title: "Run tests", caption: "32 passed", state: "completed", x: 484, y: 0 },
  { id: "gate", icon: "shield-check", title: "Approve patch", caption: "Needs review", state: "waiting", x: 484, y: 230 },
  { id: "send", icon: "send", title: "Post review", caption: "Queued", state: "queued", x: 726, y: 115 },
];
const links: Connection[] = [
  { from: "start", to: "scan" }, { from: "scan", to: "check" }, { from: "scan", to: "gate" },
  { from: "check", to: "send" }, { from: "gate", to: "send" },
];
const initial = {
  comments: {} as Record<string, Comment[]>,
  strokes: [] as Stroke[],
  nodes: [
    { id: "one", title: "Show the smallest useful diff", caption: "01   /   Scope", color: "lemon", x: 0, y: 93 },
    { id: "two", title: "Find a reviewer by file owner", caption: "02   /   Routing", color: "mint", x: 222, y: 0 },
    { id: "three", title: "Keep the final call human", caption: "03   /   Review", color: "lilac", x: 222, y: 186 },
    { id: "four", title: "Reply in the pull request", caption: "04   /   Delivery", color: "sky", x: 444, y: 93 },
  ] as StickyNote[],
  edges: [{ from: "one", to: "two" }, { from: "two", to: "four" }, { from: "one", to: "three" }] as Connection[],
};
type Sheet = typeof initial;

function Action(p: {
  id: string; text: string; icon: IconName; onPress: () => void;
  disabled?: boolean; active?: boolean; primary?: boolean; compact?: boolean;
}) {
  const color = () => p.primary ? "text-primary-foreground" : p.active ? "text-primary" : "text-foreground";
  return (
    <If when={p.compact} else={
      <Button testID={p.id} onPress={p.onPress} disabled={p.disabled} selected={p.active}
        accessibilityLabel={p.text}
        class={`min-h-10 flex-row items-center justify-center gap-2 rounded-lg px-3 focus-visible:ring-2 disabled:opacity-40 ${p.primary ? "bg-primary hover:opacity-90" : "hover:bg-muted selected:bg-primary/10"}`}>
        <Icon name={p.icon} class={color()} />
        <Text class={"text-sm font-medium " + color()}>{p.text}</Text>
      </Button>
    }>
      <IconButton testID={p.id} icon={p.icon} label={p.text} disabled={p.disabled}
        active={p.active} onPress={p.onPress} compact />
    </If>
  );
}

export function WorkflowEditor() {
  // The initial layout fits a phone without shrinking labels to a few pixels.
  // Resizing later preserves the positions the user has edited.
  const compact = windowSize().width < 700;
  const stacked = [
    { x: 0, y: 0 }, { x: 196, y: 0 }, { x: 0, y: 100 }, { x: 196, y: 100 }, { x: 98, y: 200 },
  ];
  const nodes = signal<WorkflowNode[]>(compact ? steps.map((s, i) => ({ ...s, ...stacked[i]!, compact })) : steps);
  const edges = signal<Connection[]>(compact ? links.map(e => ({ ...e, axis: e.from === "start" ? "horizontal" : "vertical" })) : links);
  const versions = signal<{ nodes: WorkflowNode[]; edges: Connection[] }[]>([]);
  const title = signal("");
  const run = signal(128);
  const history = signal<string[]>([]);
  const editing = signal(false);
  const showLog = signal(false);
  let serial = 0;
  function saveVersion() {
    versions.set([...versions().slice(-19), { nodes: nodes(), edges: edges() }]);
  }
  function restoreVersion() {
    const old = versions().at(-1);
    if (!old) return;
    selected.set("gate");
    // Revert the graph edits without reversing the decision on the active run.
    const active = new Map(nodes().map(n => [n.id, n]));
    nodes.set(old.nodes.map(n => {
      const live = active.get(n.id);
      return live ? { ...n, state: live.state, caption: live.caption } : n;
    }));
    edges.set(old.edges);
    versions.set(versions().slice(0, -1));
    title.set("");
  }
  function editStep(insert: boolean) {
    const value = title().trim();
    if (!value) return;
    saveVersion();
    const target = current();
    if (insert) {
      const id = "step-" + ++serial;
      const next: WorkflowNode = { id, x: target.x + 242, y: target.y, title: value, state: "queued", caption: "Draft" };
      nodes.set([...nodes().map(n => n.x > target.x ? { ...n, x: n.x + 242 } : n), next]);
      edges.set([...edges().map(e => e.from === target.id ? { from: id, to: e.to } : e), {from: target.id, to: id}]);
      selected.set(id);
    } else nodes.set(nodes().map(n => n.id === target.id ? { ...n, title: value } : n));
    title.set("");
  }
  const selected = signal("gate");
  const current = () => nodes().find(n => n.id === selected())!;
  const outcome = signal<"pending" | "approved" | "rejected">("pending");
  function restart() {
    run.set(run() + 1);
    outcome.set("pending");
    selected.set("gate");
    nodes.set(nodes().map(n => {
      const original = steps.find(s => s.id === n.id);
      return original ? { ...n, state: original.state, caption: original.caption }
        : { ...n, state: "queued", caption: "Draft" };
    }));
  }
  function decide(approved: boolean) {
    history.set(["Run " + run() + (approved ? " approved" : " rejected"), ...history()].slice(0, 12));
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
        <View class="flex-row flex-wrap items-center gap-1 border-b border-border bg-card px-4 py-2">
          <Action id="edit-flow" icon="square-pen" compact={windowSize().width < 660} text="Edit step" active={editing()} onPress={() => editing.set(!editing())} />
          <Action id="version" icon="history" compact={windowSize().width < 660} text={"Restore v" + versions().length} disabled={!versions().length} onPress={restoreVersion} />
          <Action id="run-log" icon="list" compact={windowSize().width < 660} text="Run log" active={showLog()} onPress={() => showLog.set(!showLog())} />
          <View class="flex-1" />
          <Action id="restart" icon="play" primary text="Replay" onPress={restart} />
        </View>
        <If when={editing()}>
          <View class="flex-row flex-wrap items-center gap-2 bg-card p-2">
            <Input testID="step-title" placeholder="Step name" value={title()} onChange={e => title.set(e.value)}
              class="h-11 min-w-28 flex-1 rounded-lg bg-muted px-3 text-sm text-foreground" />
            <Action id="rename" icon="pencil" text="Rename" disabled={!title().trim()} onPress={() => editStep(false)} />
            <Action id="insert" icon="plus" primary text="Insert after" disabled={!title().trim()} onPress={() => editStep(true)} />
          </View>
        </If>
        <Workflow testID="flow" labels={labels} nodes={nodes()} edges={edges()} selected={selected()} fitKey={String(nodes().length)}
          onSelect={id => selected.set(id)}
          onMove={(id, point) => { saveVersion(); nodes.set(nodes().map(n => n.id === id ? { ...n, ...point } : n)); }} />
        <If when={showLog()}>
          <Scroll class="h-48 bg-card">
            <RunDrawer defaultOpen title={"Run " + run()} labels={{ steps: "Steps", log: "Log", data: "Data" }}
              steps={nodes().map(n => ({id: n.id, title: n.title, status: {state: n.state, label: n.caption}}))}
              log={["Run " + run() + " · " + outcome(), ...history()].join("\n")}
              data={JSON.stringify({ file: "src/preview.ts", result: outcome(), edges: edges() }, null, 2)} />
          </Scroll>
        </If>
      </View>
      <Scroll class={windowSize().width >= 900 ? "w-96 border-l border-border bg-card" : "flex-1 border-t border-border bg-card"}>
        <View class="gap-5 p-5">
          <View class="flex-row items-center gap-3">
            <AgentAvatar initials="A" name="Ada" icon="bot" />
            <View class="flex-1 gap-1">
              <Text class="text-xs font-medium text-muted-foreground">Ada   /   Run {run()}</Text>
              <Text testID="inspector" class="text-lg font-semibold leading-6 text-foreground" style={{ letterSpacing: -0.4 }}>{current().title}</Text>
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
            <View class="flex-row items-center gap-2">
              <Icon name="history" class="text-muted-foreground" size={17} />
              <Text class="text-sm font-semibold text-foreground">Run history</Text>
            </View>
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

export function WhiteboardTemplate() {
  const compact = windowSize().width < 660;
  const sheet = signal<Sheet>(compact ? {
    ...initial,
    nodes: initial.nodes.map((n, i) => ({ ...n, x: i % 2 * 190, y: Math.floor(i / 2) * 185 })),
  } : initial);
  const undo = signal<Sheet[]>([]);
  const redo = signal<Sheet[]>([]);
  const selected = signal("one");
  const draft = signal("");
  const connecting = signal(false);
  const tool = signal("select");
  const follow = signal(false);
  const anchor = compact ? { x: 168, y: 143 } : { x: 416, y: 44 };
  const cursors = signal([{ id: "ada", name: "Ada", ...anchor }]);
  effect(() => {
    if (!follow() || reduceMotion()) return;
    let tick = 0;
    const timer = setInterval(() => {
      tick += 0.045;
      cursors.set([{ id: "ada", name: "Ada", x: anchor.x + 78 * Math.sin(tick), y: anchor.y - 32 + 32 * Math.cos(tick) }]);
    }, 60);
    cleanup(() => clearInterval(timer));
  });
  const thread = signal(false);
  const tools = [
    { id: "select", label: "Select", icon: "mouse-pointer-2" }, { id: "pen", label: "Pen", icon: "pen-line" },
    { id: "eraser", label: "Eraser", icon: "eraser" }, { id: "shape", label: "Change shape", icon: "shapes" },
    { id: "text", label: "Plain text", icon: "type" },
  ] as const;
  function chooseTool(id: string) {
    connecting.set(false);
    tool.set(id === "text" || id === "shape" ? "select" : id);
    if (id === "text" || id === "shape") {
      const nodes = sheet().nodes.map((n): StickyNote => n.id !== selected() ? n :
        { ...n, shape: id === "text" ? "label" : n.shape === "ellipse" ? "note" : "ellipse" });
      commit({ ...sheet(), nodes });
    }
  }
  function tidy() {
    const nodes = sheet().nodes.map((n, i) => ({...n, x: i % 3 * 210, y: Math.floor(i / 3) * 182}));
    commit({ ...sheet(), nodes });
  }
  function comment(text: string) {
    const comments = sheet().comments;
    const existing = comments[selected()] ?? [];
    const items = [...existing, {id: String(existing.length), author: "You", text}];
    commit({ ...sheet(), comments: { ...comments, [selected()]: items } });
  }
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
    const comments = { ...sheet().comments };
    delete comments[selected()];
    commit({ ...sheet(), nodes, edges, comments });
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
        <Action id="add" icon="plus" primary text="Note" disabled={!draft().trim()} onPress={() => save(true)} />
        <Action id="edit" icon="replace" compact text="Replace" disabled={!draft().trim()} onPress={() => save(false)} />
        <Action id="color" icon="palette" compact text="Color" onPress={recolor} />
        <Action id="delete" icon="trash-2" compact text="Delete" disabled={sheet().nodes.length <= 1} onPress={removeSelected} />
        <Action id="tidy" icon="wand-sparkles" compact={windowSize().width < 1050} text="Tidy" onPress={tidy} />
        <Action id="comments" icon="message-circle" compact={windowSize().width < 1050} text={"Comments · " + (sheet().comments[selected()]?.length ?? 0)}
          active={thread()} onPress={() => thread.set(!thread())} />
        <Action id="follow" icon="user-round" compact={windowSize().width < 1050} text={follow() ? "Following Ada" : "Follow Ada"} active={follow()} onPress={() => follow.set(!follow())} />
        <Action id="connect" icon="link-2" compact={windowSize().width < 1050} text={connecting() ? "Pick target…" : "Connect"} active={connecting()} onPress={() => { tool.set("select"); connecting.set(!connecting()); }} />
        <Action id="undo" icon="undo-2" compact text="Undo" disabled={!undo().length} onPress={() => restore(true)} />
        <Action id="redo" icon="redo-2" compact text="Redo" disabled={!redo().length} onPress={() => restore(false)} />
      </View>
      <View class={windowSize().width >= 800 ? "flex-1 flex-row" : "flex-1"}>
        <View class="flex-1">
          <Whiteboard testID="board" labels={labels} nodes={sheet().nodes} edges={sheet().edges}
            selected={selected()} onSelect={select} onMove={move} strokes={sheet().strokes}
            drawing={tool() === "pen" ? "pen" : tool() === "eraser" ? "eraser" : undefined}
            cursors={cursors()} follow={follow() ? "ada" : undefined}
            onStroke={points => commit({ ...sheet(), strokes: [...sheet().strokes, {id: String(++next), points}] })}
            onErase={id => commit({ ...sheet(), strokes: sheet().strokes.filter(line => line.id !== id) })} />
          <View class={windowSize().width >= 660 ? "absolute left-4 top-4" : "absolute left-2 top-2"}>
            <ToolRail horizontal={windowSize().width < 660} tools={tools} selected={tool()} onSelect={chooseTool} />
          </View>
          <If when={sheet().strokes.length}>
            <Text testID="strokes" class="absolute bottom-4 left-4 text-xs text-muted-foreground">{sheet().strokes.length} strokes</Text>
          </If>
        </View>
        <If when={thread()}>
          <Scroll class={windowSize().width >= 800 ? "w-72 border-l border-border bg-card" : "h-52 bg-card"}>
            <View class="gap-3 p-4">
              <Text class="text-sm font-semibold text-foreground">{sheet().nodes.find(n => n.id === selected())?.title}</Text>
              <Comments comments={sheet().comments[selected()] ?? []} placeholder="Add a comment" sendLabel="Post" onSend={comment} />
            </View>
          </Scroll>
        </If>
      </View>
    </View>
  );
}
