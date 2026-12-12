import { expect, open, test } from "nsh/test";

test("compose, stop and remove an attachment", async () => {
  const app = await open("./App.tsx", { width: 1000, height: 1800 });
  await app.press("id:library");
  await app.type("Describe a task", "Review patch");
  await app.press("Send");
  expect(app.shows("text:Review patch")).toBe(true);
  await app.press("Stop");
  expect(app.shows("text:Stopped")).toBe(true);
  await app.press("Remove");
  expect(app.shows("text:Drop files here")).toBe(true);
  await app.press("id:sample-ResponseVersions >> Regenerate");
  expect(app.shows("text:3 / 3")).toBe(true);
});

test("show distributed cost, timing and folded logs", async () => {
  const app = await open("./App.tsx", { width: 1000, height: 2600 });
  await app.press("id:library");
  await app.press("id:group-Runs");
  expect(app.shows("text:$0.22")).toBe(true);
  expect(app.shows("id:sample-TraceView")).toBe(true);
  await app.press("More · 1");
  expect(app.texts().join(" ")).toContain("Bundled");
});

test("review edits and inspect command output", async () => {
  const app = await open("./App.tsx", { width: 960, height: 3200 });
  await app.press("id:library");
  await app.press("id:group-Tools");
  await app.press("Desktop");
  await app.press("Continue");
  await app.press("Agent decides");
  expect(app.shows("text:Target Desktop")).toBe(true);
  await app.press("Keep remaining");
  expect(app.shows("text:Possibly fixes previews")).toBe(false);
  await app.press("Run 128");
  await app.press("Log");
  expect(app.shows("text:Run finished")).toBe(true);
  await app.press("id:sample-FileExplorer >> src");
  await app.press("id:sample-FileExplorer >> preview.ts");
  expect(app.shows("text:File preview")).toBe(true);
});

test("inspect health factors and find a gap in the week", async () => {
  const app = await open("./App.tsx", { width: 990, height: 2600 });
  await app.press("id:library");
  await app.press("id:group-Data");
  await app.press("Test coverage");
  expect(app.shows("text:84% of statements")).toBe(true);
  await app.press("Find time");
  expect(app.shows("text:Mon at minute 570")).toBe(true);
  await app.press("Join");
  expect(app.shows("text:Join requested")).toBe(true);
});

test("scope search, validate a draft and post a comment", async () => {
  const app = await open("./App.tsx", { width: 1000, height: 2300 });
  await app.press("id:library");
  await app.press("id:group-Team");
  await app.press("id:sample-SegmentedControl >> Personal");
  await app.press("Last review");
  expect(app.shows("text:Searching solo for Last review")).toBe(true);
  await app.press("Create");
  expect(app.shows("text:Name required")).toBe(true);
  await app.press("Draft");
  await app.press("Create");
  expect(app.shows("text:Created Review assistant")).toBe(true);
  await app.type("Leave a comment", "@Ad");
  await app.press("@Ada");
  await app.press("Post");
  expect(app.shows("text:@Ada")).toBe(true);
  await app.press("Mark all read");
  expect(app.shows("text:Unread · 0")).toBe(true);
});

test("inspect citations, edit the plan and control context and spend", async () => {
  const app = await open("./App.tsx", { width: 1000, height: 3200 });
  await app.press("id:library");
  await app.press("References · 1");
  expect(app.shows("text:Each view responds to the state it reads.")).toBe(true);
  await app.press("Skip");
  await app.press("Include");
  await app.press("Approve plan");
  expect(app.shows("text:1 / 1")).toBe(true);
  await app.press("Compact");
  expect(app.shows("text:2300 / 9000")).toBe(true);
  await app.press("Undo compact");
  expect(app.shows("text:8200 / 9000")).toBe(true);
  await app.press("Resume");
  expect(app.shows("text:Budget $0.50")).toBe(true);
});
