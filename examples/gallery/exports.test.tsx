import * as Extended from "dev-ui/extended";
import { expect, test, open } from "nsh/test";
import * as Dev from "dev-ui";
import { coreGroups, extendedGroups, inventory, groups } from "./inventory.ts";
import * as Templates from "dev-ui/templates";
import { publicComponents as components, unlistedComponents } from "./upstream.ts";

test("expose the 55 DesignMe components and both NSH templates", () => {
  expect(coreGroups.flatMap(g => [...g.items]).sort()).toEqual([...components].sort());
  expect(new Set(components).size).toBe(55);
  for (const name of components) expect(typeof Dev[name]).toBe("function");
  expect(typeof Templates.WorkflowEditor).toBe("function");
  expect(typeof Templates.WhiteboardTemplate).toBe("function");
});

test("mount a standalone sample for every upstream component", async () => {
  const app = await open("./App.tsx", {width: 1280, height: 6400});
  await app.press("id:library");
  for (const group of groups) {
    await app.press("id:group-" + group.id);
    for (const name of group.items) {
      expect(app.shows("id:sample-" + name)).toBe(true);
    }
  }
});

test("search the entire library and focus a single component", async () => {
  const app = await open("./App.tsx", {width: 1240, height: 860});
  await app.press("id:library");
  await app.type("id:find-component", "trace view");
  await app.press("id:pick-TraceView");
  expect(app.shows("id:sample-TraceView")).toBe(true);
  expect(app.shows("id:sample-ParallelAgents")).toBe(false);
  await app.press("id:group-Runs");
  expect(app.shows("id:sample-ParallelAgents")).toBe(true);
});

test("export every unlisted sample only once in the combined inventory", () => {
  expect(extendedGroups.flatMap(g => [...g.items]).sort()).toEqual([...unlistedComponents].sort());
  expect(unlistedComponents.length).toBe(56);
  expect(new Set(inventory.map(c => c.name)).size).toBe(111);
  for (const group of extendedGroups) {
    for (const name of group.items) expect(typeof Extended[name]).toBe("function");
  }
});

for (const group of groups) {
  test("open every " + group.id + " sample alone on a phone", async () => {
    const app = await open("./App.tsx", {width: 390, height: 844});
    await app.press("id:library");
    let previous = "";
    for (const name of group.items) {
      await app.type("id:find-component", name);
      await app.press("id:pick-" + name);
      const bounds = app.layout("id:sample-" + name);
      expect(!!bounds && bounds.x >= 0 && bounds.x + bounds.width <= 390 && bounds.height > 58).toBe(true);
      if (previous) expect(app.shows("id:sample-" + previous)).toBe(false);
      previous = name;
    }
  });
}
