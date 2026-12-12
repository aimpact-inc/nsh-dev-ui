import { expect, open, test } from "nsh/test";

async function tools() {
  const app = await open("./App.tsx", {platform: "linux", width: 1170, height: 6100});
  await app.press("id:library");
  await app.press("id:group-Tools");
  return app;
}

test("execute a fuzzy match, skip a disabled row with the keyboard and submit an agent question", async () => {
  const app = await tools();
  await app.type("text:Filter commands", "oppt");
  expect(app.shows("role:option[Open patch]")).toBe(true);
  expect(app.shows("role:option[Preferences]")).toBe(false);
  await app.keyboard.press("enter");
  expect(app.shows("text:Patch requested")).toBe(true);
  await app.keyboard.press("down");
  await app.keyboard.press("enter");
  expect(app.shows("text:Settings requested")).toBe(true);
  await app.type("text:Filter commands", "Explain layout");
  await app.keyboard.press("enter");
  expect(app.shows("text:Asked Explain layout")).toBe(true);
});

test("filter memories, discard an edit, add and remove a rule without affecting other entries", async () => {
  const app = await tools();
  const m = "id:sample-TeamMemory >> ";
  await app.press(m + "Context");
  expect(app.shows(m + "Edit")).toBe(false);
  await app.press(m + "Rules");
  await app.press(m + "Edit");
  await app.type(m + "Edit", " first");
  await app.press(m + "Cancel");
  expect(app.shows(m + "text:Always write a test")).toBe(true);
  await app.press(m + "Edit");
  await app.type(m + "Edit", " first");
  await app.press(m + "Save");
  expect(app.shows(m + "text:Always write a test first")).toBe(true);
  await app.press(m + "Add memory");
  expect(app.enabled(m + "Save")).toBe(false);
  await app.type(m + "Add memory", "Use Bun");
  await app.press(m + "Save");
  await app.press(m + "Forget >> nth=0");
  expect(app.shows(m + "text:Use Bun")).toBe(true);
  expect(app.shows(m + "text:Reading release notes")).toBe(true);
});

test("defer an elevated level until confirmed and update the connection count", async () => {
  const app = await tools();
  const panel = "id:sample-ToolConnections >> ";
  await app.press(panel + "Allow");
  expect(app.shows(panel + "text:Access · allow")).toBe(false);
  await app.press(panel + "Cancel");
  await app.press(panel + "Allow");
  await app.press(panel + "Confirm");
  expect(app.shows(panel + "text:Access · allow")).toBe(true);
  await app.press(panel + "Off");
  await app.press(panel + "Connect tool");
  await app.press(panel + "Calendar");
  await app.press(panel + "Test connections");
  expect(app.shows(panel + "text:Connected · 1")).toBe(true);
  expect(app.shows(panel + "Connect tool")).toBe(false);
});

test("recover a failed source and inspect a replay in the drawer", async () => {
  const app = await tools();
  await app.press("Retry sync");
  expect(app.shows("text:42 / 84 pages")).toBe(true);
  await app.press("Finish sync");
  expect(app.shows("text:Synced")).toBe(true);
  await app.press("Remove source");
  await app.press("Add guide");
  expect(app.shows("text:Indexing")).toBe(true);
  await app.press("Run 128");
  await app.press("text:Unit tests");
  expect(app.shows("text:Step Unit tests")).toBe(true);
  await app.press("Replay");
  await app.press("Log");
  expect(app.shows("text:Testing")).toBe(true);
  await app.press("Data");
  expect(app.shows('text:{"tests":32}')).toBe(true);
});

test("schedule on custom days, pause and run without double starting", async () => {
  const app = await tools();
  await app.press("Weekly checks");
  expect(app.shows("text:Monday · Paused")).toBe(true);
  await app.press("Run now");
  expect(app.enabled("Run now")).toBe(false);
  await app.press("Finish checks");
  expect(app.shows("text:Passed just now")).toBe(true);
  await app.press("New schedule");
  await app.type("Task name", "Check release");
  expect(app.enabled("Schedule")).toBe(false);
  await app.press("Weekdays");
  await app.press("Fri");
  expect(app.shows("text:Mon, Tue, Wed, Thu at 09:00")).toBe(true);
  await app.press("Schedule");
  expect(app.shows("text:Check release")).toBe(true);
  await app.press("Delete job >> nth=1");
  expect(app.shows("text:Check release")).toBe(false);
});

test("reveal nested file hits, preserve parent folders and restore the original expansion", async () => {
  const app = await tools();
  const tree = "id:sample-FileExplorer >> ";
  await app.press(tree + "Only changed");
  expect(app.shows(tree + "text:2 changed files")).toBe(true);
  expect(app.shows(tree + "text:index.ts")).toBe(false);
  await app.type(tree + "Filter files", "app");
  await app.press(tree + "App.tsx");
  expect(app.shows(tree + "text:src/ui/App.tsx")).toBe(true);
  await app.type(tree + "Filter files", "z");
  expect(app.shows(tree + "text:No files found")).toBe(true);
  await app.clear(tree + "Filter files");
  await app.press(tree + "Only changed");
  expect(app.shows(tree + "text:preview.ts")).toBe(false);
  await app.press(tree + "src");
  expect(app.shows(tree + "text:index.ts")).toBe(true);
});

test("restore manual folders after empty and successive queries in the standalone explorer", async () => {
  const app = await open("./App.tsx", {width: 1120, height: 840});
  await app.press("id:library");
  await app.press("id:group-Tools");
  await app.press("id:pick-FileExplorer");
  const tree = "id:sample-FileExplorer >> ";
  const filter = tree + "Filter files";
  await app.press(tree + "src");
  expect(app.shows(tree + "text:index.ts")).toBe(true);
  for (const query of ["App", "preview"]) {
    await app.type(filter, query);
    expect(app.shows(tree + (query === "App" ? "text:App.tsx" : "text:preview.ts"))).toBe(true);
    await app.type(filter, "unmatched");
    expect(app.shows(tree + "text:No files found")).toBe(true);
    await app.clear(filter);
    expect(app.shows(tree + "text:index.ts")).toBe(true);
    expect(app.shows(tree + "text:App.tsx")).toBe(false);
  }
});
