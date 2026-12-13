import { expect, open, test } from "nsh/test";
import { organize, tidyStroke } from "../../src/templates/organize.ts";

async function board() {
  const app = await open("./App.tsx", {platform: "linux", width: 1400, height: 920, clock: {}});
  await app.press("id:whiteboard");
  return app;
}

test("group Chinese and English notes and keep unrecognized ideas", () => {
  const result = organize(["Code coverage", "增加测试", "通知团队", "记录一下"].map((title, i) => ({
    id: String(i), caption: "", title, x: 0, y: 0, color: "mint" as const,
  })), true);
  expect(result.frames.map(f => f.title)).toEqual(["Quality · 2", "People · 1", "Other ideas · 1"]);
  expect(result.nodes[0]!.x).toBe(result.nodes[1]!.x);
  expect(result.nodes[0]!.y).not.toBe(result.nodes[1]!.y);
});

test("straighten near-lines and close boxes while leaving handwriting alone", () => {
  const line = {id: "line", points: [{x: 0, y: 0}, {x: 50, y: 4}, {x: 110, y: 0}]};
  expect(tidyStroke(line).points.length).toBe(2);
  const box = {id: "rect", points: [{x: 0, y: 2}, {x: 95, y: 0}, {x: 100, y: 83}, {x: 4, y: 80}, {x: 3, y: 1}]};
  expect(tidyStroke(box).points.at(-1)).toEqual({x: 0, y: 0});
  const handwriting = {id: "pen", points: [{x: 0, y: 0}, {x: 10, y: 18}, {x: 5, y: 6}, {x: 20, y: 4}]};
  expect(tidyStroke(handwriting)).toBe(handwriting);
});

test("move multiple notes as one, duplicate the group and undo to the original selection", async () => {
  const app = await board();
  const first = "id:board-node-one", second = "id:board-node-two";
  const x = (id: string) => app.layout(id)!.x;
  const a = x(first), b = x(second);
  await app.press("Multi-select");
  await app.press(second);
  expect(app.shows("text:2 selected")).toBe(true);
  await app.drag(second, {x: 46, y: 25});
  expect(Math.round(x(first) - a)).toBe(46);
  expect(Math.round(x(second) - b)).toBe(46);
  await app.press("id:duplicate");
  expect(app.shows("id:board-node-note-1")).toBe(true);
  expect(app.shows("id:board-node-note-2")).toBe(true);
  await app.press("id:delete");
  expect(app.shows("id:board-node-note-1")).toBe(false);
  await app.press("id:undo");
  expect(app.shows("id:board-node-note-2")).toBe(true);
  await app.press("id:undo");
  expect(app.shows("text:2 selected")).toBe(true);
  await app.press("id:undo");
  expect(x(first)).toBe(a);
  expect(x(second)).toBe(b);
});

test("restore the exact camera, theme frames and note positions on undo and redo", async () => {
  const app = await board();
  await app.drag("id:board-surface", {x: 56, y: 32});
  await app.press("id:board-in");
  const node = "id:board-node-one";
  const start = app.layout(node)!;
  await app.press("id:group-notes");
  expect(app.shows("text:3 themes")).toBe(true);
  expect(app.shows("id:board-frame-people")).toBe(true);
  expect(app.shows("text:People · 2")).toBe(true);
  await app.press("id:undo");
  expect(app.shows("id:board-frame-people")).toBe(false);
  expect(app.layout(node)!.x).toBe(start.x);
  expect(app.layout(node)!.y).toBe(start.y);
  await app.press("id:redo");
  expect(app.shows("id:board-frame-people")).toBe(true);
  await app.press("id:tidy");
  expect(app.shows("id:board-frame-people")).toBe(false);
});

test("pin comments on their own notes, resolve a thread and undo its deletion", async () => {
  const app = await board();
  await app.press("id:comments");
  await app.type("Add a comment", "Try a smaller diff");
  await app.press("Post");
  expect(app.shows("id:board-pin-one")).toBe(true);
  await app.press("Resolve");
  await app.press("id:board-node-two");
  expect(app.shows("Reopen")).toBe(false);
  await app.type("Add a comment", "Assign Ada");
  await app.press("Post");
  expect(app.shows("text:Threads · 2")).toBe(true);
  await app.press("id:thread-one");
  await app.press("Reopen");
  expect(app.shows("text:Try a smaller diff")).toBe(true);
  await app.press("id:delete");
  expect(app.shows("id:board-pin-one")).toBe(false);
  await app.press("id:undo");
  expect(app.shows("id:board-pin-one")).toBe(true);
  expect(app.shows("text:Try a smaller diff")).toBe(true);
});

test("fit mobile groups without overlapping tools or the comment composer", async () => {
  const app = await open("./App.tsx", {width: 390, height: 844});
  await app.press("id:whiteboard");
  await app.press("id:group-notes");
  const frame = () => app.layout("id:board-frame-people")!;
  const select = app.layout("label:Select")!;
  expect(frame().y > select.y + select.height).toBe(true);
  await app.press("id:comments");
  const bottom = app.layout("id:board-frame-delivery")!;
  expect(app.layout("Add a comment")!.y > bottom.y + bottom.height).toBe(true);
  expect(parseInt(app.texts().find(t => t.endsWith("%")) ?? "") >= 80).toBe(true);
});

test("do not route editing keys to drawing tools", async () => {
  const app = await board();
  await app.type("id:note-text", "preview");
  expect(app.shows("id:board-ink")).toBe(false);
  await app.submit("id:note-text");
  expect(app.shows("text:preview")).toBe(true);
  await app.press("id:board-node-one");
  await app.keyboard.press("p");
  expect(app.shows("id:board-ink")).toBe(true);
  await app.keyboard.press("v");
  expect(app.shows("id:board-ink")).toBe(false);
});
