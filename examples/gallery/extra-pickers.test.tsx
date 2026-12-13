import { convertAmount } from "dev-ui/extended";
import { expect, open, test } from "nsh/test";

async function samples() {
  const app = await open("./App.tsx", {width: 1200, height: 4800});
  await app.press("id:library");
  await app.press("id:group-Pickers");
  return app;
}

test("search regions and reverse a conversion without changing its value", async () => {
  const app = await samples();
  await app.press("Japan");
  await app.type("Find a region", "NZD");
  await app.press("New Zealand");
  expect(app.shows("text:NZD")).toBe(true);
  expect(app.shows("text:800.00 TWD")).toBe(true);
  await app.press("Swap");
  expect(app.shows("text:25.00 USD")).toBe(true);
});

test("exclude a stage, clear filters, insert and remove a typed field reference", async () => {
  const app = await samples();
  await app.press("Add filter");
  await app.press("Stage");
  await app.press("is not");
  await app.press("Completed");
  expect(app.shows("text:Align labels")).toBe(false);
  await app.press("Clear filters");
  expect(app.shows("text:Align labels")).toBe(true);
  await app.press("Insert field");
  await app.type("Search fields", "number");
  await app.press("Pull request · number");
  expect(app.shows("text:Pull request · number")).toBe(true);
  await app.press("Remove number");
  expect(app.shows("text:Pull request · number")).toBe(false);
});

test("switch one context, apply an interval and inspect agenda notes", async () => {
  const app = await samples();
  await app.press("Design");
  await app.press("Quality");
  expect(app.shows("text:Quality")).toBe(true);
  expect(app.shows("text:Drafts")).toBe(true);
  await app.press("Sprint 2");
  await app.press("Apply");
  expect(app.shows("text:Report from 2026-01-19 to 2026-01-30")).toBe(true);
  await app.press("Design review");
  await app.press("Prepare notes");
  expect(app.shows("text:Notes ready")).toBe(true);
});

test("ignore unavailable rates, invalid input and zero denominators", () => {
  const rates = [{code: "A", rate: 1}, {code: "B", rate: 0}, {code: "C", rate: 0.25}];
  const pay = {from: "A", to: "C", amount: 4};
  expect(convertAmount(pay, rates)).toBe(1);
  expect(convertAmount({...pay, from: "B"}, rates)).toBe(null);
  expect(convertAmount({...pay, to: "Z"}, rates)).toBe(null);
  expect(convertAmount({...pay, amount: NaN}, rates)).toBe(null);
});
