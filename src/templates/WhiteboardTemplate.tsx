import { cleanup, effect, reduceMotion, Scroll, signal, View, windowSize, type Point } from "nsh";
import { Text, Input } from "../typography.tsx";
import { Action, labels } from "./Toolbar.tsx";
import {
  Comments, ToolRail, Whiteboard, type Comment, type Stroke, type Connection, type StickyNote,
} from "../index.ts";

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
