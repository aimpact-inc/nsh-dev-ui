import { expect, open, test } from "nsh/test";

async function library(group: string) {
  const app = await open("./App.tsx", { width: 1060, height: 5000 });
  await app.press("id:library");
  await app.press("id:group-" + group);
  return app;
}

test("only allow a nonempty selection and send the selected duration", async () => {
  const app = await library("Runs");
  await app.press("Read files");
  expect(app.enabled("Allow")).toBe(false);
  await app.press("Suggest changes");
  await app.press("This session");
  await app.press("Allow");
  expect(app.shows("text:Allowed edit · session")).toBe(true);
  await app.press("Revoke");
  await app.press("Deny");
  expect(app.shows("text:Denied")).toBe(true);
  await app.press("Review again");
  expect(app.enabled("Allow")).toBe(true);
});

test("recover from a failed approval and omit disabled scopes", async () => {
  const app = await open("./ReviewFixture.tsx");
  await app.press("Allow");
  expect(app.shows("text:Network unavailable")).toBe(true);
  await app.press("Allow");
  expect(app.shows("text:Allowed read")).toBe(true);
  expect(app.shows("text:Network unavailable")).toBe(false);
});

test("navigate back to amend a choice and apply remaining edits separately", async () => {
  const app = await library("Tools");
  expect(app.enabled("Continue")).toBe(false);
  await app.press("Web");
  await app.press("Continue");
  await app.press("Back");
  await app.press("Desktop");
  await app.press("Continue");
  await app.press("Stable");
  await app.press("Continue");
  expect(app.shows("text:Target Desktop · stable")).toBe(true);
  expect(app.shows("text:Ready to build")).toBe(true);
  await app.press("Keep >> nth=0");
  await app.press("Discard remaining");
  expect(app.shows("text:Fix preview length")).toBe(true);
  expect(app.shows("text:Tests passed")).toBe(true);
  expect(app.shows("text:All tests passed")).toBe(false);
  expect(app.shows("text:Review complete")).toBe(true);
});

test("inspect context before and after summarizing and control the run", async () => {
  const app = await library("Chat");
  await app.press("id:sample-ContextMeter >> Conversation");
  expect(app.shows("text:20 messages")).toBe(true);
  await app.press("Compact");
  expect(app.shows("text:1 summary")).toBe(true);
  expect(app.shows("text:Context almost full")).toBe(false);
  await app.press("id:sample-RunCost >> Pause at 90%");
  await app.press("Resume");
  expect(app.shows("id:sample-RunCost >> text:Running")).toBe(true);
});

test("inspect a running toast, stop and retry in place and dismiss the result", async () => {
  const app = await library("Runs");
  await app.press("Index steps");
  expect(app.shows("text:Read 120 documents")).toBe(true);
  await app.press("Stop indexing");
  expect(app.shows("text:Indexing stopped")).toBe(true);
  await app.press("Retry indexing");
  expect(app.shows("text:Indexing docs")).toBe(true);
  await app.press("Stop indexing");
  await app.press("id:sample-Toast >> Dismiss");
  expect(app.shows("text:Show toast")).toBe(true);
});

test("hold the toast clock on hover and resume for its remaining lifetime", async () => {
  const app = await open("./ReviewFixture.tsx", {platform: "linux", clock: {}});
  await app.clock!.runFor(500);
  await app.hover("text:Saved");
  await app.clock!.runFor(1700);
  expect(app.shows("text:Saved")).toBe(true);
  await app.hover("text:Repository");
  await app.clock!.runFor(800);
  expect(app.shows("text:Dismissed")).toBe(true);
});

test("dismiss with a horizontal swipe and preserve vertical scroll gestures", async () => {
  const app = await open("./ReviewFixture.tsx", {platform: "linux", clock: {}});
  await app.drag("text:Saved", {y: 90});
  expect(app.shows("text:Saved")).toBe(true);
  await app.drag("text:Saved", {x: 90});
  expect(app.shows("text:Dismissed")).toBe(true);
});

test("show the latest notice first and let the user inspect older work", async () => {
  const app = await library("Tools");
  expect(app.shows("id:sample-ToastStack >> text:Building")).toBe(true);
  await app.press("Updates · 2");
  expect(app.shows("id:sample-ToastStack >> text:Tests complete")).toBe(true);
  await app.press("id:sample-ToastStack >> Dismiss >> nth=0");
  expect(app.shows("id:sample-ToastStack >> text:Building")).toBe(false);
  expect(app.shows("id:sample-ToastStack >> text:Tests complete")).toBe(true);
  expect(app.shows("Updates · 2")).toBe(false);
});

test("keep inline controls stable on hover and expand the standalone notice stack", async () => {
  const app = await open("./App.tsx", {platform: "linux", width: 1120, height: 2700});
  await app.press("id:library");
  await app.press("id:group-Tools");
  const panel = "id:sample-ToastStack >> ";
  const before = app.layout("id:sample-RunDrawer")!.y;
  await app.hover(panel + "text:Building");
  expect(app.shows(panel + "text:Tests complete")).toBe(false);
  expect(app.layout("id:sample-RunDrawer")!.y).toBe(before);
  await app.press("id:pick-ToastStack");
  await app.hover(panel + "text:Building");
  expect(app.shows(panel + "text:Tests complete")).toBe(true);
  await app.hover("id:library");
  expect(app.shows(panel + "text:Tests complete")).toBe(false);
});
