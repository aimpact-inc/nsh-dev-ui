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
  expect(app.shows("text:Target Desktop")).toBe(true);
  await app.press("Keep");
  expect(app.shows("text:Possibly fixes previews")).toBe(false);
  await app.press("Run 128");
  await app.press("Log");
  expect(app.shows("text:Run finished")).toBe(true);
  await app.press("› src");
  await app.press("id:sample-FileExplorer >> preview.ts");
  expect(app.shows("text:File preview")).toBe(true);
});
