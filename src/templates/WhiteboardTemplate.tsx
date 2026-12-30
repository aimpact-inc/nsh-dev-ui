import { cleanup, keymap, effect, reduceMotion, Scroll, signal, View, windowSize, type InputRef, type Point } from "nsh";
import { Chip, Row } from "../parts.tsx";
import { organize, tidyStroke, topicTitles } from "./organize.ts";
import { Text, Input } from "nsh-design/typography";
import { Action, labels } from "./Toolbar.tsx";
import {
  Comments, ToolRail, Whiteboard, type Comment, type BoardFrame, type BoardViewport, type Stroke, type Connection, type StickyNote,
} from "../index.ts";

const initial = {
  frames: [] as BoardFrame[],
  resolved: {} as Record<string, boolean>,
  comments: {} as Record<string, Comment[]>,
  strokes: [] as Stroke[],
  nodes: [
    { id: "one", color: "lemon", x: 0, y: 93 },
    { id: "two", color: "mint", x: 222, y: 0 },
    { id: "three", color: "lilac", x: 222, y: 186 },
    { id: "four", color: "sky", x: 444, y: 93 },
  ] as const,
  edges: [{ from: "one", to: "two" }, { from: "two", to: "four" }, { from: "one", to: "three" }] as Connection[],
};
type Sheet = Omit<typeof initial, "nodes"> & { nodes: StickyNote[] };
interface Snapshot { sheet: Sheet; ids: string[]; view: BoardViewport }
const colors = ["lemon", "lilac", "mint", "sky"] as const;

/**
 * Every string of the board. The sample notes are seeded from it at mount,
 * so a host that changes the language has to mount the template again.
 */
export interface WhiteboardLabels {
  zoom: { fit: string; zoomIn: string; zoomOut: string };
  notes: Record<typeof initial.nodes[number]["id"], { title: string; caption: string }>;
  topics: typeof topicTitles;
  tools: { select: string; multi: string; pen: string; eraser: string; shape: string; text: string };
  noteText: string; notePlaceholder: string; addNote: string; replace: string; color: string; duplicate: string;
  remove: string; tidy: string; group: string; comments: (count: number) => string;
  following: string; follow: string; pickTarget: string; connect: string; undo: string; redo: string;
  selected: (count: number) => string; themes: (count: number) => string; strokes: (count: number) => string;
  threads: (count: number) => string;
  addComment: string; post: string; resolve: string; reopen: string;
  /** The author of a new comment. */
  author: string;
  copyCaption: string; newCaption: string;
}

const english: WhiteboardLabels = {
  zoom: labels,
  notes: {
    one: {title: "Show the smallest useful diff", caption: "01   /   Scope"},
    two: {title: "Find a reviewer by file owner", caption: "02   /   Routing"},
    three: {title: "Keep the final call human", caption: "03   /   Review"},
    four: {title: "Reply in the pull request", caption: "04   /   Delivery"},
  },
  topics: topicTitles,
  tools: {select: "Select", multi: "Multi-select", pen: "Pen", eraser: "Eraser", shape: "Change shape", text: "Plain text"},
  noteText: "Note text", notePlaceholder: "Write a note…", addNote: "Note", replace: "Replace", color: "Color",
  duplicate: "Duplicate", remove: "Delete", tidy: "Tidy", group: "Group ideas", comments: count => "Comments · " + count,
  following: "Following Ada", follow: "Follow Ada", pickTarget: "Pick target…", connect: "Connect",
  undo: "Undo", redo: "Redo",
  selected: count => count + " selected", themes: count => count + " themes", strokes: count => count + " strokes",
  threads: count => "Threads · " + count,
  addComment: "Add a comment", post: "Post", resolve: "Resolve", reopen: "Reopen",
  author: "You",
  copyCaption: "Copy", newCaption: "New idea",
};

export function WhiteboardTemplate(p: { shortcuts?: boolean; labels?: WhiteboardLabels }) {
  const text = () => p.labels ?? english;
  const compact = () => windowSize().width < 660;
  const sheet = signal<Sheet>({
    ...initial,
    nodes: initial.nodes.map((n, i) => ({
      ...n, ...text().notes[n.id], ...(compact() ? { x: i % 2 * 190, y: Math.floor(i / 2) * 185 } : {}),
    })),
  });
  const undo = signal<Snapshot[]>([]);
  const redo = signal<Snapshot[]>([]);
  const ids = signal(["one"]);
  const selected = () => ids().at(-1) ?? "";
  const has = (id: string) => ids().includes(id);
  const draft = signal("");
  const editing = signal(false);
  const connecting = signal(false);
  const multiple = signal(false);
  const tool = signal("select");
  const follow = signal(false);
  const thread = signal(false);
  const fit = signal<string | BoardViewport>("initial");
  let view: BoardViewport = {x: 0, y: 0, zoom: 1};
  let framing = 0;
  let next = 0;
  let input: InputRef | undefined;
  const tools = [
    { id: "select", icon: "mouse-pointer-2", shortcut: "V" },
    { id: "multi", icon: "square-dashed", shortcut: "Shift" },
    { id: "pen", icon: "pen-line", shortcut: "P" },
    { id: "eraser", icon: "eraser", shortcut: "E" },
    { id: "shape", icon: "shapes" },
    { id: "text", icon: "type" },
  ] as const;
  const rail = () => tools.map(t => ({
    ...t, label: text().tools[t.id], shortcut: p.shortcuts && "shortcut" in t ? t.shortcut : undefined,
  }));
  const anchor = () => compact() ? { x: 168, y: 143 } : { x: 416, y: 44 };
  const cursors = signal([{ id: "ada", name: "Ada", ...anchor() }]);
  effect(() => {
    if (!follow() || reduceMotion()) return;
    let tick = 0;
    const timer = setInterval(() => {
      tick += 0.045;
      cursors.set([{ id: "ada", name: "Ada", x: anchor().x + 78 * Math.sin(tick), y: anchor().y - 32 + 32 * Math.cos(tick) }]);
    }, 60);
    cleanup(() => clearInterval(timer));
  });

  function commit(value: Sheet, selection = ids(), refit = false) {
    undo.set([...undo().slice(-49), {sheet: sheet(), ids: ids(), view}]);
    sheet.set(value);
    ids.set(selection);
    redo.set([]);
    connecting.set(false);
    if (refit) { follow.set(false); fit.set(String(++framing)); }
  }
  function resetDraft() {
    editing.set(false);
    draft.set("");
  }
  function restore(back: boolean) {
    const source = back ? undo : redo;
    const target = back ? redo : undo;
    const snapshot = source().at(-1);
    if (!snapshot) return;
    const previous = sheet();
    target.set([...target(), {sheet: previous, ids: ids(), view}]);
    source.set(source().slice(0, -1));
    sheet.set(snapshot.sheet);
    ids.set(snapshot.ids);
    follow.set(false);
    fit.set({...snapshot.view});
    connecting.set(false);
    resetDraft();
  }
  function select(id: string, extend = false) {
    const from = selected();
    if (connecting() && from && from !== id) {
      const linked = (e: Connection) => e.from === from && e.to === id;
      const edges = sheet().edges.some(linked) ? sheet().edges.filter(e => !linked(e)) : [...sheet().edges, {from, to: id}];
      commit({...sheet(), edges}, [id]);
    } else if (extend || multiple()) {
      if (!has(id)) ids.set([...ids(), id]);
      else if (ids().length > 1) ids.set(ids().filter(k => k !== id));
    } else ids.set([id]);
    connecting.set(false);
    resetDraft();
  }
  function move(id: string, position: Point) {
    const origin = sheet().nodes.find(n => n.id === id);
    if (!origin) return;
    const moved = has(id) ? ids() : [id];
    const dx = position.x - origin.x, dy = position.y - origin.y;
    commit({...sheet(), nodes: sheet().nodes.map(n => moved.includes(n.id) ? {...n, x: n.x + dx, y: n.y + dy} : n)}, moved);
  }
  function chooseTool(id: string) {
    connecting.set(false);
    multiple.set(id === "multi" && !multiple());
    tool.set(id === "pen" || id === "eraser" ? id : "select");
    if (id === "select" && selected()) ids.set([selected()]);
    if (id === "text" || id === "shape") {
      const nodes = sheet().nodes.map((n): StickyNote => !has(n.id) ? n :
        { ...n, shape: id === "text" ? "label" : n.shape === "ellipse" ? "note" : "ellipse" });
      commit({ ...sheet(), nodes });
    }
  }
  function tidy() {
    const columns = compact() ? 2 : 3;
    const nodes = sheet().nodes.map((n, i) => ({...n, x: i % columns * 200, y: Math.floor(i / columns) * 182}));
    commit({ ...sheet(), nodes, frames: [], strokes: sheet().strokes.map(tidyStroke) }, ids(), true);
  }
  function group() {
    commit({ ...sheet(), ...organize(sheet().nodes, compact(), text().topics) }, ids(), true);
  }
  function comment(body: string) {
    const comments = sheet().comments;
    const existing = comments[selected()] ?? [];
    const items = [...existing, {id: String(existing.length), author: text().author, text: body}];
    commit({ ...sheet(), comments: { ...comments, [selected()]: items } });
  }
  function removeSelected() {
    if (ids().length >= sheet().nodes.length) return;
    const nodes = sheet().nodes.filter(n => !has(n.id));
    const edges = sheet().edges.filter(e => !has(e.from) && !has(e.to));
    const comments = { ...sheet().comments };
    const resolved = { ...sheet().resolved };
    for (const id of ids()) { delete comments[id]; delete resolved[id]; }
    commit({ ...sheet(), nodes, edges, comments, resolved, frames: [] }, [nodes[0]!.id], !!sheet().frames.length);
    resetDraft();
  }
  function duplicate() {
    const copies = sheet().nodes.filter(n => has(n.id));
    const renames = new Map(copies.map(n => [n.id, "note-" + ++next]));
    const nodes = copies.map(n => ({...n, id: renames.get(n.id)!, x: n.x + 36, y: n.y + 36, caption: text().copyCaption}));
    const edges = sheet().edges.filter(e => has(e.from) && has(e.to)).map(e => ({
      ...e, from: renames.get(e.from)!, to: renames.get(e.to)!,
    }));
    commit({...sheet(), nodes: [...sheet().nodes, ...nodes], edges: [...sheet().edges, ...edges], frames: []}, nodes.map(n => n.id), true);
    resetDraft();
  }
  function recolor() {
    const nodes = sheet().nodes.map(n => has(n.id)
      ? {...n, color: colors[(colors.indexOf(n.color) + 1) % colors.length]!} : n);
    commit({...sheet(), nodes});
  }
  function edit(id: string) {
    const target = sheet().nodes.find(n => n.id === id);
    if (!target) return;
    ids.set([id]);
    draft.set(target.title);
    editing.set(true);
    input?.focus();
    input?.selectAll();
  }
  function save(add: boolean) {
    const title = draft().trim();
    if (!title) return;
    if (add) {
      const id = "note-" + ++next;
      const columns = compact() ? 2 : 3;
      let x = 0, y = 0;
      for (let i = 0; i <= sheet().nodes.length * 4; i++) {
        x = i % columns * 195;
        y = Math.floor(i / columns) * 180;
        if (sheet().nodes.every(n => Math.abs(n.x - x) >= 168 || Math.abs(n.y - y) >= 150)) break;
      }
      const note: StickyNote = {id, title, caption: text().newCaption, x, y, color: "lemon"};
      commit({...sheet(), nodes: [...sheet().nodes, note], frames: []}, [id], true);
    } else {
      commit({ ...sheet(), nodes: sheet().nodes.map(n => n.id === selected() ? { ...n, title } : n) });
    }
    chooseTool("select");
    resetDraft();
  }
  const visibleNotes = () => sheet().nodes.map(n => ({
    ...n, comments: sheet().comments[n.id]?.length, resolved: sheet().resolved[n.id],
  }));
  const threads = () => sheet().nodes.filter(n => sheet().comments[n.id]?.length);
  const mini = () => windowSize().width < 1160;
  // Shortcuts are scoped to the visible gallery page. Typing always wins.
  effect(() => {
    if (!p.shortcuts) return;
    cleanup(keymap.bind({
      "mod+z": () => restore(true), "mod+shift+z": () => restore(false), "mod+d": duplicate,
      delete: removeSelected, backspace: removeSelected,
      escape: () => chooseTool("select"), v: () => chooseTool("select"),
      p: () => chooseTool("pen"), e: () => chooseTool("eraser"),
    }, {when: "notEditing"}));
  });
  return (
    <View class="flex-1">
      <View class="flex-row flex-wrap items-center gap-1 border-b border-border bg-card px-3 py-2">
        <Input ref={r => { input = r; }} testID="note-text" accessibilityLabel={text().noteText}
          class="min-h-11 w-44 rounded-lg bg-muted px-3 text-sm text-foreground" value={draft()}
          onChange={e => draft.set(e.value)} onSubmit={() => save(!editing())} placeholder={text().notePlaceholder} />
        <Action id="add" icon="plus" primary text={text().addNote} disabled={!draft().trim()} onPress={() => save(true)} />
        <Action id="edit" icon="replace" compact text={text().replace} disabled={!draft().trim()} onPress={() => save(false)} />
        <Action id="color" icon="palette" compact text={text().color} onPress={recolor} />
        <Action id="duplicate" icon="copy" compact text={text().duplicate} onPress={duplicate} />
        <Action id="delete" icon="trash-2" compact text={text().remove} disabled={sheet().nodes.length <= ids().length} onPress={removeSelected} />
        <Action id="tidy" icon="grid-2x2" compact={mini()} text={text().tidy} onPress={tidy} />
        <Action id="group-notes" icon="wand-sparkles" compact={mini()} text={text().group} onPress={group} />
        <Action id="comments" icon="message-circle" compact={mini()} text={text().comments(sheet().comments[selected()]?.length ?? 0)}
          active={thread()} onPress={() => { chooseTool("select"); thread.set(!thread()); }} />
        <Action id="follow" icon="user-round" compact={mini()} text={follow() ? text().following : text().follow} active={follow()} onPress={() => follow.set(!follow())} />
        <Action id="connect" icon="link-2" compact={mini()} text={connecting() ? text().pickTarget : text().connect} active={connecting()}
          onPress={() => { tool.set("select"); multiple.set(false); ids.set([selected()]); connecting.set(!connecting()); }} />
        <Action id="undo" icon="undo-2" compact text={text().undo} disabled={!undo().length} onPress={() => restore(true)} />
        <Action id="redo" icon="redo-2" compact text={text().redo} disabled={!redo().length} onPress={() => restore(false)} />
      </View>
      <View class={windowSize().width >= 800 ? "flex-1 flex-row" : "flex-1"}>
        <View class="flex-1">
          <If when={compact() && !thread()}>
            <View class="self-center pt-2">
              <ToolRail horizontal tools={rail()} selected={multiple() ? "multi" : tool()} onSelect={chooseTool} />
            </View>
          </If>
          <Whiteboard testID="board" labels={text().zoom} nodes={visibleNotes()} edges={sheet().edges}
            fitKey={fit()} onViewportChange={v => { view = v; }} frames={sheet().frames} selected={selected()} selection={ids()} onEdit={edit}
            onSelect={select} onMove={move} strokes={sheet().strokes}
            drawing={tool() === "pen" ? "pen" : tool() === "eraser" ? "eraser" : undefined}
            cursors={follow() || !sheet().frames.length ? cursors() : [{id: "ada", name: "Ada", x: 176, y: 156}]}
            follow={follow() ? "ada" : undefined}
            onStroke={points => commit({ ...sheet(), strokes: [...sheet().strokes, {id: String(++next), points}] })}
            onErase={id => commit({ ...sheet(), strokes: sheet().strokes.filter(line => line.id !== id) })} />
          <If when={!compact()}>
            <View class="absolute left-4 top-4">
              <ToolRail tools={rail()} selected={multiple() ? "multi" : tool()} onSelect={chooseTool} />
            </View>
          </If>
          <View class="absolute bottom-4 left-4 gap-1">
            <If when={ids().length > 1}>
              <Text testID="selection" class="rounded-lg bg-card px-2 py-1 text-xs text-foreground">{text().selected(ids().length)}</Text>
            </If>
            <If when={sheet().frames.length}>
              <Text class="rounded-lg bg-card px-2 py-1 text-xs text-foreground">{text().themes(sheet().frames.length)}</Text>
            </If>
            <If when={sheet().strokes.length}>
              <Text testID="strokes" class="text-xs text-muted-foreground">{text().strokes(sheet().strokes.length)}</Text>
            </If>
          </View>
        </View>
        <If when={thread()}>
          <Scroll class={windowSize().width >= 800 ? "w-80 border-l border-border bg-card" : "h-64 border-t border-border bg-card"}>
            <View class="gap-4 p-4">
              <Each of={[selected()]} key={id => id}>
                {id => <View class="gap-3">
                  <Row icon="message-circle" title={sheet().nodes.find(n => n.id === id())?.title ?? ""} />
                  <Comments comments={sheet().comments[id()] ?? []} placeholder={text().addComment} sendLabel={text().post} onSend={comment}
                    mentions={["Ada", "Alex"]} thread={{resolved: !!sheet().resolved[id()], resolve: text().resolve, reopen: text().reopen,
                      onChange: resolved => commit({...sheet(), resolved: {...sheet().resolved, [id()]: resolved}})}} />
                </View>}
              </Each>
              <If when={threads().length}>
                <View class="gap-2 border-t border-border pt-3">
                  <Text class="text-xs font-semibold text-muted-foreground">{text().threads(threads().length)}</Text>
                  <Each of={threads()} key={n => n.id}>
                    {n => <Chip testID={"thread-" + n().id} quiet label={n().title}
                      icon={sheet().resolved[n().id] ? "circle-check" : "message-circle"}
                      onPress={() => { chooseTool("select"); select(n().id); }} />}
                  </Each>
                </View>
              </If>
            </View>
          </Scroll>
        </If>
      </View>
    </View>
  );
}
