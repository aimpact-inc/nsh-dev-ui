import { expect, open, test } from "nsh/test";

async function runs() {
  const app = await open("./App.tsx", { width: 1200, height: 4800 });
  await app.press("id:library");
  await app.press("id:group-Runs");
  return app;
}

test("move a pending task to done, pause the team and inspect an agent log", async () => {
  const app = await runs();
  const queue = "id:sample-ApprovalQueue >> ";
  expect(app.shows(queue + "text:Needs review · 1")).toBe(true);
  await app.press(queue + "Approve");
  expect(app.shows(queue + "text:Complete · 2")).toBe(true);
  expect(app.shows(queue + "Approve")).toBe(false);
  await app.press("id:sample-ParallelAgents >> Pause all");
  expect(app.shows("text:Paused")).toBe(true);
  await app.press("id:sample-ParallelAgents >> Reviewer");
  expect(app.shows("text:Patch ready for tests")).toBe(true);
  await app.press("Resume all");
  expect(app.shows("text:Paused")).toBe(false);
  await app.press("id:sample-DelegationTree >> Lead");
  expect(app.shows("id:sample-DelegationTree >> Reviewer")).toBe(false);
  expect(app.shows("text:$0.22")).toBe(true);
});

test("clip spans at the playhead, collapse a branch, inspect output and restore the full run", async () => {
  const app = await runs();
  const timeline = "id:sample-AgentRunTimeline >> ";
  await app.press("Inspect at 2 s");
  expect(app.shows(timeline + "Verify")).toBe(false);
  expect(app.shows(timeline + "text:0.80 s")).toBe(true);
  await app.press("Full run");
  expect(app.shows(timeline + "Verify")).toBe(true);
  await app.press("id:sample-TraceView >> Plan");
  expect(app.shows("id:sample-TraceView >> Patch")).toBe(false);
  await app.press("More · 1");
  expect(app.shows("text:Bundled")).toBe(true);
  await app.press("Less");
  expect(app.shows("text:Bundled")).toBe(false);
  expect(app.shows("text:State API v2 · No results")).toBe(true);
  await app.press("Search history");
  expect(app.shows("text:State API v2 · No results")).toBe(false);
});

test("toggle activity details, inspect all loader styles, advance a plan and read edits", async () => {
  const app = await runs();
  for (const label of ["spinner", "dots", "pulse", "scan", "stars", "bars"]) {
    expect(app.shows("id:sample-ThinkingStates >> text:" + label)).toBe(true);
  }
  await app.press("Checking files");
  expect(app.shows("text:Inspecting the preview limit.")).toBe(false);
  await app.press("id:sample-StepLoader >> Edit");
  expect(app.shows("id:sample-StepLoader >> Read")).toBe(true);
  await app.press("Advance");
  await app.press("Advance");
  expect(app.shows("id:sample-StepLoader >> Ready")).toBe(true);
  await app.press("id:sample-ReasoningTrail >> Notes");
  expect(app.shows("text:Limit preview to one page")).toBe(true);
  await app.press("id:sample-ReasoningTrail >> Edits");
  expect(app.shows("text:src/preview.ts")).toBe(true);
});
