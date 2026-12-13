import { expect, open, test } from "nsh/test";

async function samples() {
  const app = await open("./App.tsx", {width: 1200, height: 4800});
  await app.press("id:library");
  await app.press("id:group-Work");
  return app;
}

test("collapse navigation, edit details and filter account rows", async () => {
  const app = await samples();
  await app.press("Collapse rail");
  await app.press("label:Documents");
  expect(app.shows("text:Opened library")).toBe(true);
  await app.press("Labels");
  expect(app.shows("text:Mobile")).toBe(true);
  await app.press("Pro");
  expect(app.shows("text:Paper Co.")).toBe(false);
  await app.press("Studio North");
  await app.press("Inspect account");
  expect(app.shows("text:Inspecting Studio North")).toBe(true);
});

test("sort tasks, skip disabled rows and preserve drafts when opening a second ticket", async () => {
  const app = await samples();
  await app.press("Cost");
  expect(app.layout("text:Run checks")!.y < app.layout("text:Apply edits")!.y).toBe(true);
  await app.press("Select all");
  expect(app.shows("text:2 selected")).toBe(true);
  await app.press("Missing preview");
  await app.type("Write a reply", "Open the board tab");
  await app.press("Weekly report");
  await app.press("Missing preview");
  await app.press("Send reply");
  await app.press("Resolved");
  expect(app.shows("text:Open the board tab")).toBe(true);
});

test("drag between columns, stop at capacity, finish a checklist and move without dragging", async () => {
  const app = await samples();
  await app.drag("id:kanban-font", { x: 220, y: 0 });
  expect(app.shows("id:lane-active >> id:kanban-font")).toBe(true);
  await app.drag("id:kanban-color", { x: 220, y: 0 });
  expect(app.shows("id:lane-todo >> id:kanban-color")).toBe(true);
  await app.press("id:kanban-icons");
  await app.press("Check spacing");
  expect(app.shows("text:2/2")).toBe(true);
  await app.press("label:Done");
  expect(app.shows("id:lane-done >> id:kanban-icons")).toBe(true);
  await app.press("Close card");
  await app.press("id:lane-todo >> Add card");
  await app.type("Card title", "Update docs");
  await app.press("Save card");
  expect(app.shows("text:Update docs")).toBe(true);
});

test("validate local invites and toggle reactions", async () => {
  const app = await samples();
  await app.type("Example address", "ada");
  await app.press("Add address");
  expect(app.shows("text:Check the address")).toBe(true);
  await app.press("ada@example.org");
  await app.press("Editor");
  await app.press("Simulate invite");
  expect(app.shows("text:Pending")).toBe(true);
  await app.press("label:Agree 2");
  expect(app.shows("label:Agree 3")).toBe(true);
  await app.press("More reactions");
  await app.press("label:Fast 0");
  expect(app.shows("label:Fast 1")).toBe(true);
});
