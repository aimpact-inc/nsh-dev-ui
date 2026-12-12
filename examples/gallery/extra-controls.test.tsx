import { expect, open, test } from "nsh/test";

async function samples() {
  const app = await open("./App.tsx", {width: 1200, height: 4800});
  await app.press("id:library");
  await app.press("id:group-Controls");
  return app;
}

test("update badges, button states, progress and a slider preset", async () => {
  const app = await samples();
  await app.press("Remove draft");
  expect(app.shows("text:Draft")).toBe(false);
  await app.press("Save draft");
  expect(app.shows("text:Saved")).toBe(true);
  expect(app.shows("text:Draft")).toBe(true);
  expect(app.shows("text:75%")).toBe(true);
  await app.press("Pause");
  expect(app.shows("text:Index paused")).toBe(true);
  await app.press("Thorough");
  expect(app.shows("text:90%")).toBe(true);
  expect(app.shows("text:20m – 80m")).toBe(true);
});

test("retain step selections, limit multiple selection and filter options", async () => {
  const app = await samples();
  await app.press("Changed files");
  await app.press("Next");
  expect(app.shows("text:Review this patch only")).toBe(true);
  await app.press("Back");
  await app.press("All sources");
  await app.press("Next");
  await app.press("Finish");
  expect(app.shows("text:Review scheduled locally")).toBe(true);
  await app.press("Build");
  expect(app.shows("text:2 selected")).toBe(true);
  await app.press("Clear checks");
  expect(app.shows("text:0 selected")).toBe(true);
  await app.type("Filter checks", "missing");
  expect(app.shows("text:No matching checks")).toBe(true);
});

test("complete the local six-cell input with dummy digits", async () => {
  const app = await samples();
  await app.type("label:Sample digits", "123456");
  expect(app.shows("text:Six digits entered")).toBe(true);
});
