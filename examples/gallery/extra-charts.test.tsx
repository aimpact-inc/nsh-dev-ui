import { barExtent, scatterBounds } from "dev-ui/extended";
import { expect, open, test } from "nsh/test";

async function samples() {
  const app = await open("./App.tsx", {width: 1200, height: 4800});
  await app.press("id:library");
  await app.press("id:group-Charts");
  return app;
}

test("inspect bar values, switch layouts and select a donut segment with buttons", async () => {
  const app = await samples();
  await app.press("Stack bars");
  await app.press("id:sample-BarChart >> Later");
  expect(app.shows("id:sample-BarChart >> text:18")).toBe(true);
  expect(app.shows("text:Group bars")).toBe(true);
  expect(app.shows("text:3000")).toBe(true);
  await app.press("id:sample-DonutChart >> Output");
  expect(app.shows("text:3000")).toBe(false);
  expect(app.shows("text:110%")).toBe(true);
});

test("inspect series, stages, points and activity without a pointer", async () => {
  const app = await samples();
  await app.press("Today");
  expect(app.shows("text:From previous 50%")).toBe(true);
  await app.press("id:sample-ScatterChart >> Detailed");
  await app.press("Next run");
  await app.press("Inspect");
  expect(app.shows("text:Inspecting Run 104")).toBe(true);
  await app.press("Commits");
  await app.press("Previous day");
  expect(app.shows("text:2026-04-25")).toBe(true);
});

test("change periods, sort a report and apply a scoring proposal", async () => {
  const app = await samples();
  await app.press("Quarter");
  await app.press("Explain trend");
  expect(app.shows("text:Longer test runs offset faster setup.")).toBe(true);
  await app.press("Change");
  expect(app.layout("text:Examples")!.y < app.layout("text:Guides")!.y).toBe(true);
  await app.press("Improve notes");
  await app.press("Apply outline");
  expect(app.shows("text:40 / 40")).toBe(true);
});

test("bar domains retain zero and separate stacked gains from losses", () => {
  const rows = [{id: "a", label: "Mon", values: [-3, 7, -1, 2, NaN]}];
  expect(barExtent(rows, 5, true)).toEqual({low: -4, high: 9});
  expect(barExtent(rows, 5, false)).toEqual({low: -3, high: 7});
  expect(barExtent([], 2, false)).toEqual({low: 0, high: 1});
  expect(scatterBounds([], "x")).toEqual([0, 1]);
  expect(scatterBounds([
    {id: "1", series: "s", x: 5, y: 1},
    {id: "2", series: "s", x: 800, y: NaN},
  ], "x")).toEqual([4, 6]);
});
