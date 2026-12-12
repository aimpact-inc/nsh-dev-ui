import type * as UI from "dev-ui";

export const groups = [
  { id: "Chat", icon: "messages-square", label: "Conversation", items: [
    "Composer", "ModelPicker", "AttachmentTray", "AnswerActionBar", "ResponseVersions",
    "FeedbackSheet", "CitationHoverCard", "LiveAnswer", "PlanReview", "ContextMeter",
    "RunCost", "SourceStack",
  ] },
  { id: "Runs", icon: "activity", label: "Agent runs", items: [
    "StatusPill", "PermissionGate", "Toast", "ApprovalQueue", "ParallelAgents",
    "DelegationTree", "AgentRunTimeline", "TraceView", "Thinking", "ThinkingStates",
    "StepLoader", "ReasoningTrail", "WebSearch", "TerminalStream",
  ] },
  { id: "Tools", icon: "blocks", label: "Workspace tools", items: [
    "DecisionPrompt", "InlineTextDiff", "ToastStack", "ActionCards", "ToolRail",
    "ZoomBar", "RunDrawer", "CommandPalette", "TeamMemory", "ToolConnections",
    "KnowledgeSources", "RecurringJobs", "FileExplorer",
  ] },
  { id: "Data", icon: "chart-no-axes-combined", label: "Charts and dates", items: [
    "LineChart", "StatCards", "HealthScore", "SetLimit", "DatePicker",
    "EventCalendar", "MeetingCard",
  ] },
  { id: "Team", icon: "users-round", label: "Team and settings", items: [
    "SegmentedControl", "SearchInput", "Form", "Comments", "Notifications",
    "ProfileMenu", "Banner", "Tooltip", "ContextMenu",
  ] },
] as const satisfies readonly {
  id: string;
  icon: UI.IconName;
  label: string;
  items: readonly (keyof typeof UI)[];
}[];

export type Group = typeof groups[number];
export type ComponentName = Group["items"][number];
export const inventory = groups.flatMap(g => g.items.map(name => ({ name, group: g })));
export const displayName = (name: string) => name.replace(/([a-z])([A-Z])/g, "$1 $2");
