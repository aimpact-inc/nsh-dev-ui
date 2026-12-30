import type { Point } from "nsh";
import type { Connection, WorkflowNode } from "../board.tsx";
import type { IconName } from "nsh-design/icons";

export const fields = {
  request: "Request number",
  author: "Author",
  file: "First changed file",
  tests: "Tests passed",
  decision: "Approval",
} as const;
export type Field = keyof typeof fields;
export type StepType = "action" | "format" | "notify";
export type Condition = "always" | "code" | "docs";
export type Scenario = "code" | "docs" | "failure";
export type Outcome = "pending" | "approved" | "rejected" | "failed";

export const stepOptions = {
  action: { icon: "zap", title: "Action" },
  format: { icon: "code-xml", title: "Format data" },
  notify: { icon: "message-square", title: "Message" },
} as const;

interface Step {
  id: string;
  title: string;
  icon: IconName;
  custom?: { kind: StepType; input: Field; condition: Condition };
}

export interface Graph {
  steps: readonly Step[];
  links: readonly Connection[];
  positions: Record<string, Point>;
}

export const reviewFlow: Graph = {
  steps: [
    { id: "start", icon: "git-pull-request", title: "Pull request" },
    { id: "scan", icon: "file-diff", title: "Review changes" },
    { id: "check", icon: "flask-conical", title: "Run tests" },
    { id: "gate", icon: "shield-check", title: "Approve patch" },
    { id: "send", icon: "send", title: "Post review" },
  ],
  links: [
    { from: "start", to: "scan" }, { from: "scan", to: "check" }, { from: "scan", to: "gate" },
    { from: "check", to: "send" }, { from: "gate", to: "send" },
  ],
  positions: {},
};

const parents = (g: Graph, id: string) => g.links.filter(e => e.to === id).map(e => e.from);

/** Text that the sample graph and its simulated runs show. */
export interface FlowText {
  steps: Record<"start" | "scan" | "check" | "gate" | "send", string>;
  outcomes: Record<Outcome, string>;
  /** Caption of a step that no run has reached. */
  unrun: string;
  opened: (request: string) => string;
  openedBy: (request: string, author: string) => string;
  changedFiles: (count: number) => string;
  checksFailed: string;
  checksFailedOutput: string;
  checksPassed: string;
  checksPassedOutput: string;
  blocked: string;
  blockedOutput: string;
  queued: string;
  queuedOutput: string;
  resolveChecks: string;
  needsReview: string;
  rejected: string;
  rejectedOutput: string;
  approved: string;
  approvedOutput: string;
  posted: string;
  postedOutput: (request: string) => string;
  skipped: string;
  skippedOutput: string;
  done: string;
  messagePreview: (value: string) => string;
}

export const flowText: FlowText = {
  steps: {start: "Pull request", scan: "Review changes", check: "Run tests", gate: "Approve patch", send: "Post review"},
  outcomes: {pending: "pending", approved: "approved", rejected: "rejected", failed: "failed"},
  unrun: "Draft",
  opened: request => "Opened · " + request,
  openedBy: (request, author) => request + " by " + author,
  changedFiles: count => "Ada · " + count + (count === 1 ? " file" : " files"),
  checksFailed: "1 failed",
  checksFailedOutput: "31 tests passed. Preview length failed.",
  checksPassed: "32 passed",
  checksPassedOutput: "32 tests passed in 1.2 s",
  blocked: "Blocked",
  blockedOutput: "An earlier step did not finish.",
  queued: "Queued",
  queuedOutput: "Waiting for approval.",
  resolveChecks: "Resolve failing checks before approval.",
  needsReview: "Needs review",
  rejected: "Rejected",
  rejectedOutput: "Rejected by reviewer.",
  approved: "Approved",
  approvedOutput: "Approved by reviewer.",
  posted: "Posted",
  postedOutput: request => "Posted the review on " + request + ".",
  skipped: "Skipped",
  skippedOutput: "Condition did not match. Continuing the workflow.",
  done: "Done",
  messagePreview: value => "Message preview · " + value,
};

// The editor can only insert between connected nodes or after a leaf.
export function insertStep(g: Graph, after: string, id: string, title: string, custom: NonNullable<Step["custom"]>): Graph {
  if (!g.steps.some(s => s.id === after) || g.steps.some(s => s.id === id)) return g;
  const step = { id, title, custom, icon: stepOptions[custom.kind].icon };
  return {
    steps: [...g.steps, step],
    links: [...g.links.map(e => e.from === after ? {from: id, to: e.to} : e), {from: after, to: id}],
    positions: {},
  };
}

export function removeStep(g: Graph, id: string): Graph {
  if (!g.steps.find(s => s.id === id)?.custom) return g;
  const incoming = parents(g, id);
  const outgoing = g.links.filter(e => e.from === id);
  const links = g.links.filter(e => e.from !== id && e.to !== id);
  for (const from of incoming) for (const {to} of outgoing) {
    if (!links.some(e => e.from === from && e.to === to)) links.push({from, to});
  }
  return {steps: g.steps.filter(s => s.id !== id), links, positions: {}};
}

export function inputsAfter(g: Graph, target: string): Field[] {
  const seen = new Set<string>();
  const todo = [target];
  while (todo.length) {
    const id = todo.pop()!;
    if (seen.has(id)) continue;
    seen.add(id);
    todo.push(...parents(g, id));
  }
  const result: Field[] = ["request", "author"];
  if (seen.has("scan")) result.push("file");
  if (seen.has("check")) result.push("tests");
  if (seen.has("gate")) result.push("decision");
  return result;
}

/** The same topological layers drive layout, the timeline and step simulation. */
export function layers(graph: Graph) {
  const ordered: Step[][] = [];
  const seen = new Set<string>();
  while (seen.size < graph.steps.length) {
    const ready = graph.steps.filter(step => !seen.has(step.id) && parents(graph, step.id).every(id => seen.has(id)));
    if (!ready.length) throw new Error("Expected a connected workflow without cycles");
    ordered.push(ready);
    for (const step of ready) seen.add(step.id);
  }
  return ordered;
}

export interface StepResult {
  state: WorkflowNode["state"];
  caption: string;
  output: string;
}

export interface Execution {
  graph: Graph;
  scenario: Scenario;
  outcome: Outcome;
  number: number;
  results: Record<string, StepResult>;
  input: Record<Field, string>;
}

export function execute(
  graph: Graph, number: number, scenario: Scenario, decision: Outcome = "pending", text: FlowText = flowText,
): Execution {
  const results: Record<string, StepResult> = {};
  const outcome = scenario === "failure" ? "failed" : decision;
  const docs = scenario === "docs";
  const input = {
    request: "#128", author: "Ada", file: docs ? "README.md" : "src/preview.ts",
    tests: scenario === "failure" ? "31" : "32", decision: outcome,
  };
  const result = (state: StepResult["state"], caption: string, output = "") => ({state, caption, output});
  for (const step of layers(graph).flat()) {
    const previous = parents(graph, step.id).map(id => results[id]!);
    const blocked = previous.some(item => item.state === "failed" || item.caption === text.blocked);
    const waiting = previous.some(item => item.state === "waiting" || item.caption === text.queued);
    let row: StepResult;
    if (blocked) row = result("queued", text.blocked, text.blockedOutput);
    else if (waiting) row = result("queued", text.queued, text.queuedOutput);
    else if (step.id === "start") row = result("completed", text.opened(input.request), text.openedBy(input.request, input.author));
    else if (step.id === "scan") row = result("completed", text.changedFiles(docs ? 1 : 3), input.file);
    else if (step.id === "check") row = scenario === "failure"
      ? result("failed", text.checksFailed, text.checksFailedOutput)
      : result("completed", text.checksPassed, text.checksPassedOutput);
    else if (step.id === "gate") {
      if (outcome === "failed") row = result("queued", text.blocked, text.resolveChecks);
      else if (outcome === "pending") row = result("waiting", text.needsReview);
      else if (outcome === "rejected") row = result("failed", text.rejected, text.rejectedOutput);
      else row = result("completed", text.approved, text.approvedOutput);
    } else if (step.id === "send") row = result("completed", text.posted, text.postedOutput(input.request));
    else {
      const {kind, input: field, condition} = step.custom!;
      if (condition !== "always" && (condition === "docs") !== docs) {
        row = result("idle", text.skipped, text.skippedOutput);
      } else {
        const value = input[field];
        const shown = field === "decision" ? text.outcomes[outcome] : value;
        const output = kind === "format" ? JSON.stringify({[field]: value})
          : kind === "notify" ? text.messagePreview(shown) : step.title + " · " + shown;
        row = result("completed", text.done, output);
      }
    }
    results[step.id] = row;
  }
  return {graph, number, scenario, outcome, input, results};
}

export function layout(g: Graph, execution: Execution, compact: boolean, text: FlowText = flowText): WorkflowNode[] {
  const nodes: WorkflowNode[] = [];
  const ordered = layers(g);
  const sharedFirst = compact && ordered[0]?.length === 1 && ordered[1]?.length === 1;
  ordered.forEach((level, col) => level.forEach((step, rank) => {
    const row = sharedFirst ? Math.max(0, col - 1) : col;
    const desktop = {x: col * 242, y: (rank + (2 - level.length) / 2) * 230};
    const mobile = {x: sharedFirst && col < 2 ? col * 196 : (rank + (2 - level.length) / 2) * 196, y: row * 100};
    const pos = g.positions[positionKey(step.id, compact)] ?? (compact ? mobile : desktop);
    const result = execution.results[step.id];
    nodes.push({
      id: step.id, icon: step.icon, title: step.title, ...pos, compact,
      state: result?.state ?? "queued", caption: result?.caption ?? text.unrun,
    });
  }));
  return nodes;
}

export const positionKey = (id: string, compact: boolean) => (compact ? "narrow/" : "wide/") + id;
