import { expect, open, test } from "nsh/test";
import { execute, insertStep, layers, removeStep, reviewFlow } from "../../src/templates/flow.ts";

test("inserting before a fork preserves its two branches and removing it restores the dependency set", () => {
  const graph = insertStep(reviewFlow, "scan", "extra", "Report author",
    {kind: "notify", input: "author", condition: "always"});
  expect(layers(graph).map(row => row.map(s => s.id))).toEqual([["start"], ["scan"], ["extra"], ["check","gate"], ["send"]]);
  expect(execute(graph, 129, "code").results.extra?.output).toBe("Message preview · Ada");
  expect(removeStep(graph, "gate")).toBe(graph);
  const restored = removeStep(graph, "extra");
  expect(layers(restored)).toEqual(layers(reviewFlow));
  expect(execute(restored, 130, "code", "approved").results.send?.caption).toBe("Posted");
});

test("a new step waits for approval, consumes upstream data and can be removed and restored", async () => {
  const app = await open("./App.tsx", {width: 1420, height: 1050});
  await app.press("id:edit-flow");
  await app.type("id:step-title", "Notify owner");
  await app.press("Message");
  await app.press("Approval");
  await app.press("id:insert");
  expect(app.shows("text:Unrun changes")).toBe(true);
  await app.press("id:flow-node-gate");
  expect(app.shows("id:decision-approve")).toBe(false);
  await app.press("id:restart");
  await app.press("id:flow-node-step-1");
  expect(app.shows("text:Waiting for approval.")).toBe(true);
  await app.press("id:flow-node-gate");
  await app.press("id:decision-approve");
  await app.press("id:flow-node-step-1");
  expect(app.shows("text:Message preview · approved")).toBe(true);
  await app.press("id:edit-flow");
  await app.press("id:remove-step");
  expect(app.shows("id:flow-node-step-1")).toBe(false);
  await app.press("id:version");
  expect(app.shows("id:flow-node-step-1")).toBe(true);
  expect(app.shows("id:decision-approve")).toBe(false);
  await app.press("id:redo-flow");
  expect(app.shows("id:flow-node-step-1")).toBe(false);
  await app.press("id:restart");
  await app.press("id:run-log");
  await app.press("#129");
  await app.press("Data");
  expect(app.texts().join(" ")).toContain("Message preview · approved");
});

test("a conditional step is skipped for code and consumes the changed file on a docs run", async () => {
  const app = await open("./App.tsx", {width: 1460, height: 1024});
  await app.press("id:flow-node-scan");
  await app.press("id:edit-flow");
  await app.type("id:step-title", "Prepare documentation");
  await app.press("Format data");
  await app.press("First changed file");
  await app.press("Docs only");
  await app.press("id:insert");
  await app.press("id:restart");
  await app.press("id:flow-node-step-1");
  expect(app.shows("text:Condition did not match. Continuing the workflow.")).toBe(true);
  await app.press("id:flow-node-start");
  await app.press("Docs only");
  await app.press("id:restart");
  expect(app.shows("text:README.md")).toBe(true);
  await app.press("id:flow-node-step-1");
  expect(app.shows('text:{"file":"README.md"}')).toBe(true);
});

test("failed test runs cannot be approved, a retry creates a distinct run, and rejection blocks downstream work", async () => {
  const app = await open("./App.tsx", {width: 1260, height: 920});
  await app.press("id:flow-node-start");
  await app.press("Failing test");
  await app.press("id:restart");
  await app.press("id:tests");
  expect(app.shows("text:31 tests passed. Preview length failed.")).toBe(true);
  await app.press("id:flow-node-gate");
  expect(app.shows("id:decision-approve")).toBe(false);
  await app.press("id:flow-node-check");
  await app.press("Retry with fixed input");
  await app.press("id:decision-reject");
  await app.press("id:run-log");
  await app.press("Log");
  expect(app.texts().join(" ")).toContain("Run 129 failed");
  expect(app.texts().join(" ")).toContain("Post review · Blocked");
});

test("a phone keeps the canvas height and readable labels while editing and inspecting runs", async () => {
  const app = await open("./App.tsx", {width: 390, height: 844});
  const height = app.layout("id:flow")!.height;
  for (const id of ["edit-flow", "run-log"]) {
    await app.press("id:" + id);
    expect(app.layout("id:flow")!.height).toBe(height);
    expect(parseInt(app.texts().find(t => t.endsWith("%")) ?? "") >= 90).toBe(true);
  }
});
