import { expect, open, test } from "nsh/test";

test("fit includes both ends of a long chain, even below one percent on a phone", async () => {
  const app = await open("./BoardFixture.tsx", { width: 390, height: 844 });
  expect(app.shows("text:Inside")).toBe(true);
  expect(app.shows("text:17%")).toBe(true);
  await app.press("id:graph-node-first");
  expect(app.shows("text:<1%")).toBe(true);
  expect(app.shows("text:Inside")).toBe(true);
  await app.press("id:graph-in");
  expect(app.shows("text:Clipped")).toBe(true);
  await app.press("id:graph-out");
  expect(app.shows("text:Inside")).toBe(true);
  await app.press("id:graph-in");
  await app.press("id:graph-fit");
  expect(app.shows("text:Inside")).toBe(true);
});
