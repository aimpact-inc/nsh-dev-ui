import * as Extended from "dev-ui/extended";
import { expect, test, open } from "nsh/test";
import * as Dev from "dev-ui";
import { coreGroups, extendedGroups, inventory, groups } from "./inventory.ts";
import * as Templates from "dev-ui/templates";

// bydesignme/designme-dev 4af23ba, packages/react/src/index.ts, components/ only.
const components = [
  "LiveAnswer", "Composer", "AnswerActionBar", "ResponseVersions",
  "ModelPicker", "AttachmentTray", "FeedbackSheet", "Thinking",
  "ReasoningTrail", "ParallelAgents", "DelegationTree", "ApprovalQueue",
  "TraceView", "WebSearch", "AgentRunTimeline", "ContextMeter",
  "RunCost", "ToastStack", "Toast", "StatusPill",
  "StepLoader", "ThinkingStates", "PlanReview", "PermissionGate",
  "DecisionPrompt", "ActionCards", "InlineTextDiff", "TerminalStream",
  "CitationHoverCard", "SourceStack", "ToolRail", "ZoomBar",
  "RunDrawer", "CommandPalette", "TeamMemory", "ToolConnections",
  "KnowledgeSources", "RecurringJobs", "FileExplorer", "LineChart",
  "HealthScore", "StatCards", "DatePicker", "SegmentedControl",
  "EventCalendar", "MeetingCard", "Tooltip", "SearchInput",
  "Form", "Banner", "Comments", "Notifications",
  "ProfileMenu", "ContextMenu", "SetLimit",
] as const satisfies readonly (keyof typeof Dev)[];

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
  expect(new Set(inventory.map(c => c.name)).size).toBe(inventory.length);
  for (const group of extendedGroups) {
    for (const name of group.items) expect(typeof Extended[name]).toBe("function");
  }
});
