import { expect, open, test } from "nsh/test";

async function samples() {
  const app = await open("./App.tsx", {width: 1200, height: 4800});
  await app.press("id:library");
  await app.press("id:group-Edit");
  return app;
}

test("switch files, inspect a changed line and undo scheduled delivery", async () => {
  const app = await samples();
  await app.press("text:  return 25;");
  expect(app.shows("text:Show the first page")).toBe(true);
  await app.press("config.ts");
  expect(app.shows("text:export const limit = 25;")).toBe(true);
  await app.press("Tomorrow");
  await app.press("Simulate send");
  expect(app.shows("text:Scheduled locally")).toBe(true);
  await app.press("Undo send");
  expect(app.shows("text:Simulate send")).toBe(true);
});

test("accept a proposal and preview, apply and undo a sentence rewrite", async () => {
  const app = await samples();
  await app.press("Full");
  await app.press("Accept mode");
  expect(app.shows("text:Accepted full")).toBe(true);
  await app.press("Undo choice");
  await app.press("Shorten");
  expect(app.shows("text:Review the new board.")).toBe(true);
  await app.press("Keep edit");
  expect(app.shows("text:We are going to review the new board.")).toBe(false);
  await app.press("Undo edit");
  expect(app.shows("text:We are going to review the new board.")).toBe(true);
});

test("apply a native mark, inspect Markdown and undo it", async () => {
  const app = await samples();
  await app.press("Select all text");
  await app.press("Bold");
  await app.press("Show Markdown");
  expect(app.texts().join(" ")).toContain("**Review notes**");
  await app.press("Undo formatting");
  await app.press("Show Markdown");
  expect(app.texts().join(" ")).not.toContain("**Review notes**");
  await app.press("id:group-Chat");
  expect(app.shows("id:sample-Composer")).toBe(true);
});

test("tune icon size, keep a slide and pass reference IDs to local variants", async () => {
  const app = await samples();
  await app.press("Try larger icons");
  expect(app.shows("text:24 px")).toBe(true);
  await app.press("id:sample-Carousel >> Next slide");
  expect(app.shows("text:Dawn")).toBe(true);
  await app.press("Keep");
  expect(app.shows("text:Unkeep")).toBe(true);
  await app.press("Square");
  await app.press("Build variants");
  await app.press("Use as reference");
  await app.press("Vary");
  expect(app.shows("text:square · 1 references")).toBe(true);
});
