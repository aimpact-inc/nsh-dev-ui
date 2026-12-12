import type * as Extended from "dev-ui/extended";
import type * as UI from "dev-ui";

export const coreGroups = [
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

export const extendedGroups = [
  { id: "Controls", icon: "sliders-horizontal", label: "Controls", items: [
    "Badge", "Buttons", "Progress", "Slider", "NumberField", "Stepper", "MultiSelect", "OtpField",
  ] },
  { id: "Pickers", icon: "list-filter", label: "Pickers and filters", items: [
    "CountrySelect", "CurrencyConverter", "FilterMenu", "DataPicker", "ContextSwitcher", "DateRangePicker", "Agenda",
  ] },
  { id: "Charts", icon: "chart-no-axes-combined", label: "More charts", items: [
    "BarChart", "DonutChart", "RadarChart", "RadialGoals", "FunnelChart", "ScatterChart", "ActivityHeatmap", "MetricInsight", "TopPages", "ScoreBreakdown",
  ] },
  { id: "Work", icon: "panels-top-left", label: "Workspaces", items: [
    "WorkspaceRail", "DetailsPanel", "AccountTable", "TaskTable", "TicketList", "KanbanBoard", "InviteToCollaborate", "Reactions",
  ] },
  { id: "Account", icon: "credit-card", label: "Account and billing", items: [
    "SignIn", "SocialSignIn", "PricingCards", "PaymentForm",
  ] },
  { id: "Edit", icon: "pencil-line", label: "Authoring", items: [
    "CodeViewer", "DraftReview", "ProposalCard", "RewriteToolbar", "RichTextEditor", "DesignTuner", "Carousel", "ImageGeneration",
  ] },
  { id: "Agent", icon: "bot", label: "Agent sessions", items: [
    "ToolCall", "Steering", "AgentSettings", "EvalResults", "HumanHandoff", "BrowserSession", "VoiceOrb", "ArtifactCard", "AgentHarness",
  ] },
  { id: "Canvas", icon: "workflow", label: "Canvas tools", items: [
    "CanvasToolbar", "AutomationCanvas",
  ] },
] as const satisfies readonly {
  id: string;
  icon: UI.IconName;
  label: string;
  items: readonly (keyof typeof Extended)[];
}[];

export const groups = [...coreGroups, ...extendedGroups] as const;
export type Group = typeof groups[number];
export type ComponentName = Group["items"][number];
export const inventory = groups.flatMap(g => g.items.map(name => ({ name, group: g })));
export const isExtended = (g: Group) => extendedGroups.some(other => other.id === g.id);
export const displayName = (name: string) => name.replace(/([a-z])([A-Z])/g, "$1 $2");
