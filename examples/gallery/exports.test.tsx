import { expect, test } from "nsh/test";
import * as Dev from "dev-ui";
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
  expect(new Set(components).size).toBe(55);
  for (const name of components) expect(typeof Dev[name]).toBe("function");
  expect(typeof Templates.WorkflowEditor).toBe("function");
  expect(typeof Templates.WhiteboardTemplate).toBe("function");
});
