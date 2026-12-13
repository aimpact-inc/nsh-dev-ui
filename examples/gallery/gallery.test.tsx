import { expect, open, test } from "nsh/test";

test("a node selects the inspector and the host resolves the gate", async () => {
  const app = await open("./App.tsx", { width: 1360, height: 900 });
  expect(app.shows("id:decision-approve")).toBe(true);
  expect(app.layout("id:diff")!.height).toBe(84);
  await app.press("id:flow-node-check");
  await app.press("id:tests");
  expect(app.shows("text:32 tests passed in 1.2 s")).toBe(true);
  await app.press("id:flow-node-gate");
  await app.press("id:decision-approve");
  expect(app.shows("id:decision-approve")).toBe(false);
  await app.press("id:flow-node-send");
  expect(app.shows("text:Posted the review on #128.")).toBe(true);
});

test("notes can be moved, edited, connected and restored", async () => {
  const app = await open("./App.tsx", { width: 1180, height: 800 });
  await app.press("id:whiteboard");
  const node = "id:board-node-one";
  const left = () => app.layout(node)!.x;
  const x = left();
  await app.drag(node, { x: 48, y: 16 });
  expect(Math.round(left() - x)).toBe(48);
  await app.press("id:undo");
  expect(left()).toBe(x);
  await app.press("id:redo");
  expect(Math.round(left() - x)).toBe(48);
  await app.type("id:note-text", "Try a replay");
  await app.press("id:add");
  expect(app.shows("id:board-node-note-1")).toBe(true);
  await app.press("id:connect");
  await app.press("id:board-node-two");
  await app.press("id:undo");
  expect(app.shows("id:board-node-note-1")).toBe(true);
  await app.press("id:undo");
  expect(app.shows("id:board-node-note-1")).toBe(false);
  await app.press("id:workflow");
  await app.press("id:whiteboard");
  expect(Math.round(left() - x)).toBe(48);
});

test("narrow layout and dark theme support zoom and fit", async () => {
  const app = await open("./App.tsx", { width: 390, height: 844, colorScheme: "dark" });
  expect(app.shows("id:flow-node-start")).toBe(true);
  const start = app.layout("id:flow-node-start")!.x;
  await app.press("id:flow-in");
  expect(app.layout("id:flow-node-start")!.x).not.toBe(start);
  await app.press("id:flow-fit");
  expect(app.layout("id:flow-node-start")!.x).toBe(start);
  await app.press("id:theme");
  expect(app.shows("label:Dark")).toBe(true);
});

test("editing and removing a sticky is reversible", async () => {
  const app = await open("./App.tsx", { width: 1200, height: 800 });
  await app.press("id:whiteboard");
  await app.type("id:note-text", "Capture a failing test");
  await app.press("id:edit");
  expect(app.shows("text:Capture a failing test")).toBe(true);
  const first = "id:board-node-one";
  const before = app.viewStyle(first)?.backgroundColor;
  await app.press("id:color");
  expect(app.viewStyle(first)?.backgroundColor).not.toBe(before);
  await app.press("id:delete");
  expect(app.shows(first)).toBe(false);
  await app.press("id:undo");
  expect(app.shows(first)).toBe(true);
});

test("panning moves the scene and rejecting cancels the simulated review", async () => {
  const app = await open("./App.tsx", { width: 1360, height: 900 });
  const x = () => app.layout("id:flow-node-start")!.x;
  const start = x();
  await app.drag("id:flow-surface", { x: 30, y: 55 });
  expect(Math.round(x() - start)).toBe(30);
  await app.press("id:decision-reject");
  await app.press("id:flow-node-send");
  expect(app.shows("text:Review cancelled.")).toBe(true);
});

test("version edits and inspect a previous run after replay", async () => {
  const app = await open("./App.tsx", { width: 1440, height: 1060 });
  await app.press("id:edit-flow");
  await app.type("id:step-title", "Notify owner");
  await app.press("id:insert");
  expect(app.shows("id:flow-node-step-1")).toBe(true);
  await app.press("id:version");
  expect(app.shows("id:flow-node-step-1")).toBe(false);
  await app.press("id:decision-approve");
  await app.press("id:restart");
  await app.press("id:run-log");
  await app.press("Log");
  expect(app.texts().join(" ")).toContain("Run 128 approved");
  expect(app.shows("id:decision-approve")).toBe(true);
});

test("draw and undo ink, then add a comment scoped to the selected note", async () => {
  const app = await open("./App.tsx", { width: 1360, height: 900 });
  await app.press("id:whiteboard");
  await app.press("Pen");
  try {
    await app.touch([{id: 1, actions: [
      {type: "down", target: "id:board-ink", position: {x: 160, y: 140}},
      {type: "move", position: {x: 270, y: 190}},
      {type: "up"},
    ]}]);
  } catch (error) {
    // The NSH desktop and web drivers provide pointer drags instead of touch injection.
    if ((error as { code?: string }).code !== "ERR_NSH_TEST_UNSUPPORTED") throw error;
    await app.drag("id:board-ink", {x: 110, y: 50});
  }
  expect(app.shows("id:strokes")).toBe(true);
  await app.press("id:undo");
  expect(app.shows("id:strokes")).toBe(false);
  await app.press("Select");
  await app.press("id:comments");
  await app.type("Add a comment", "Review here");
  await app.press("Post");
  expect(app.shows("text:Review here")).toBe(true);
  await app.press("id:board-node-two");
  expect(app.shows("text:Review here")).toBe(false);
});
