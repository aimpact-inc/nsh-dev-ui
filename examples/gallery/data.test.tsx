import { expect, open, test } from "nsh/test";
import { eventLanes, findSlot, parseDay } from "dev-ui";

async function data() {
  const app = await open("./App.tsx", {width: 1280, height: 5400, platform: "linux"});
  await app.press("id:library");
  await app.press("id:group-Data");
  return app;
}

test("use calendar arithmetic across leap years, month ends and invalid input", () => {
  expect(parseDay("in 1 month", "2028-01-31")).toBe("2028-02-29");
  expect(parseDay("1个月后", "2027-01-31")).toBe("2027-02-28");
  expect(parseDay("兩週後", "2027-12-31")).toBe("2028-01-14");
  expect(parseDay("週三", "2027-12-31")).toBe("2028-01-05");
  expect(parseDay("saturday", "2027-12-31")).toBe("2028-01-01");
  expect(parseDay("明天", "2028-02-29")).toBe("2028-03-01");
  expect(parseDay("2027-02-29", "2027-02-27")).toBe(null);
  expect(parseDay("in -1 day", "2027-12-31")).toBe(null);
});

test("place overlapping events side by side and avoid offering occupied or disabled time", () => {
  const days = [{id: "a", label: "Sat", disabled: true}, {id: "b", label: "Mon"}];
  const events = [[0, 10], [4, 15], [30, 45], [5, 7], [35, 40], [99, 100]].map(([start, end], i) => ({
    day: "b", id: String(i), label: String(i), start: start!, end: end!,
  }));
  expect(eventLanes(events, "b", [0, 60]).map(block => block.cluster.width)).toEqual([3, 3, 3, 2, 2]);
  expect(findSlot(days, events, [0, 60], 15)).toEqual({day: "b", start: 15});
  expect(findSlot(days, events, [0, 60], 16)).toBe(null);
  expect(findSlot(days, events, [0, 60], 0)).toBe(null);
});

test("inspect chart points, toggle the forecast and retain at least one series", async () => {
  const app = await data();
  const chart = "id:sample-LineChart >> ";
  await app.press("Previous day");
  expect(app.shows(chart + "text:Sat")).toBe(true);
  expect(app.shows(chart + "text:8")).toBe(true);
  await app.press(chart + "Forecast");
  expect(app.shows(chart + "text:—")).toBe(true);
  await app.press(chart + "Previous");
  expect(app.enabled(chart + "role:button[Current]")).toBe(false);
  await app.press("Last 3 days");
  expect(app.shows(chart + "text:Mon")).toBe(false);
  await app.press(chart + "Forecast");
  await app.press("30 days");
  expect(app.shows("id:sample-StatCards >> text:154")).toBe(true);
  await app.press("Test coverage");
  await app.press("Stable builds");
  expect(app.shows("text:84% of statements")).toBe(false);
  expect(app.shows("text:9 of 10 builds passed")).toBe(true);
});

test("snap a monthly limit with the keyboard, warn below forecast and clear at the threshold", async () => {
  const app = await data();
  await app.type("label:Edit cap", "");
  await app.keyboard.press("down");
  await app.keyboard.press("down");
  expect(app.shows("text:$23 / $40")).toBe(true);
  expect(app.shows("text:Projected spend exceeds the cap")).toBe(true);
  await app.keyboard.press("up");
  expect(app.shows("text:Projected spend exceeds the cap")).toBe(false);
});

test("enter a relative date, clear it and choose a range from a preset", async () => {
  const app = await data();
  const field = "Try tomorrow or in 2 weeks";
  await app.type(field, "tomorrow");
  await app.submit(field);
  expect(app.shows("text:2026-12-15")).toBe(true);
  await app.press("Clear date");
  await app.type(field, "not a day");
  await app.submit(field);
  expect(app.shows("text:Enter a valid date")).toBe(true);
  await app.press("Choose a range");
  await app.press("Work week");
  expect(app.shows("text:2026-12-14 – 2026-12-18")).toBe(true);
});

test("move a meeting, adjust it by one step, then add an event and recompute availability", async () => {
  const app = await data();
  await app.drag("id:calendar-standup", {y: 54});
  expect(app.shows("text:Mon · 10:00 – 10:30 · Ada, Alex")).toBe(true);
  await app.press("Earlier");
  expect(app.shows("text:Mon · 9:45 – 10:15 · Ada, Alex")).toBe(true);
  await app.press("Find time");
  expect(app.shows("text:Mon · 9:00 – 9:30")).toBe(true);
  expect(app.enabled("Save event")).toBe(false);
  await app.type("Event name", "Triage");
  await app.press("Save event");
  await app.press("Find time");
  expect(app.shows("text:Mon · 10:15 – 10:45")).toBe(true);
  await app.press("Discard");
  await app.press("Day");
  await app.press("Triage");
  await app.press("Prep notes");
  expect(app.shows("text:Notes for Triage")).toBe(true);
});

test("show the countdown, active meeting and disabled join after the end", async () => {
  const app = await data();
  await app.press("Meeting actions");
  await app.press("Before");
  expect(app.shows("text:In 10 min")).toBe(true);
  await app.press("Live");
  expect(app.shows("text:In progress")).toBe(true);
  await app.press("After");
  expect(app.enabled("Join")).toBe(false);
});
