import { appendStep } from "dev-ui/extended";
import { expect, open, test } from "nsh/test";

async function samples() {
  const app = await open("./App.tsx", {width: 1200, height: 4800});
  await app.press("id:library");
  await app.press("id:group-Canvas");
  return app;
}

test("pin a world location, pan, zoom, fit and start or stop a run", async () => {
  const app = await samples();
  await app.press("Pin a comment");
  await app.press("id:tools-surface", {position: {x: 160, y: 110}});
  const pin = "id:tools-marker-1";
  expect(app.shows(pin)).toBe(true);
  const start = app.layout(pin)!;
  await app.press("Pan right");
  expect(Math.round(app.layout(pin)!.x - start.x)).toBe(40);
  await app.press("Actual size");
  expect(app.shows("id:sample-CanvasToolbar >> text:100%")).toBe(true);
  await app.press("id:tools-fit");
  expect(app.layout(pin)!.x).toBe(start.x);
  await app.press("id:sample-CanvasToolbar >> Run sample");
  expect(app.shows("text:Reading…")).toBe(true);
  await app.press("Stop sample");
  expect(app.shows("text:Reading…")).toBe(false);
});

test("add branches, inspect inputs, move a step and enforce the host limit", async () => {
  const app = await samples();
  await app.press("Add step");
  await app.type("Search step types", "summary");
  await app.press("Add summary");
  await app.type("Summary text", "New preview");
  expect(app.shows("id:automation-node-step1 >> text:New preview")).toBe(true);
  const x = app.layout("id:automation-node-step1")!.x;
  await app.drag("id:automation-node-step1", {x: 35, y: 12});
  expect(Math.round(app.layout("id:automation-node-step1")!.x - x)).toBe(35);
  await app.press("id:automation-node-b");
  await app.press("Add step");
  await app.press("Check build");
  expect(app.shows("text:Step limit reached")).toBe(true);
  await app.press("id:sample-AutomationCanvas >> Run sample");
  expect(app.shows("text:Running 4 steps · 3 links")).toBe(true);
  await app.press("Stop sample");
  expect(app.shows("text:Run stopped")).toBe(true);
});

test("avoid overlapping siblings, missing parent references and duplicate node IDs", () => {
  const step = {id: "a", label: "Note"};
  const root = appendStep({nodes: [], edges: []}, step, undefined, "root");
  expect(appendStep(root, step, "root", "root")).toBe(root);
  expect(appendStep(root, step, "missing", "note")).toBe(root);
  const siblings = appendStep(appendStep(root, step, "root", "one"), step, "root", "two");
  expect(siblings.nodes[2]!.x).toBe(siblings.nodes[1]!.x);
  expect(siblings.nodes[2]!.y).not.toBe(siblings.nodes[1]!.y);
  expect(siblings.edges).toEqual([{from: "root", to: "one"}, {from: "root", to: "two"}]);
});
