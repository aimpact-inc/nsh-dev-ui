import { Data, Collaboration } from "./Basics.tsx";
import { Scroll, signal, View } from "nsh";
import { Tools } from "./Tools.tsx";
import { Sample } from "./Sample.tsx";
import * as UI from "dev-ui";
import { Chip, Row } from "../../src/parts.tsx";

const sources = [{ id: "docs", label: "NSH guide", quote: "Each view responds to the state it reads." }];
const done = { state: "completed", label: "Done" } as const;
const working = { state: "working", label: "Running" } as const;
const spans: UI.Span[] = [
  { id: "plan", label: "Plan", start: 0, duration: 1.2, kind: "model", tokens: 640 },
  { id: "edit", label: "Patch", start: 1.2, duration: 3.8, kind: "tool" },
  { id: "verify", label: "Verify", start: 5, duration: 1, kind: "app" },
];

function Conversation() {
  const input = signal("");
  const compact = signal(false);
  const capped = signal(true);
  const plan = signal<UI.PlanItem[]>([{id: "test", title: "Check the build", done: false}]);
  const sending = signal(false);
  const model = signal("fast");
  const feedback = signal(false);
  const status = signal("Draft");
  const files = signal<UI.Upload[]>([{ id: "file", label: "index.ts", percent: 82 }]);
  const index = signal(0);
  const count = signal(2);
  const actions = (["Copy", "Regenerate", "Rate", "Listen"] as const).map(label => ({
    id: label, label, icon: ({ Copy: "copy", Regenerate: "refresh-cw", Rate: "thumbs-up", Listen: "volume-2" } as const)[label], run() {
      if (label === "Rate") feedback.set(true);
      if (label === "Regenerate") { index.set(count()); count.set(count() + 1); }
      status.set(label + " requested");
    },
  }));
  return (
    <View class="gap-4">
      <Row title="Conversation" detail={status()} />
      <Sample title="Composer">
        <UI.Composer text={input()} placeholder="Describe a task" sendLabel="Send" stopLabel="Stop" running={sending()}
          onChange={v => input.set(v)} onSend={text => { status.set(text); sending.set(true); }}
          onStop={() => { sending.set(false); status.set("Stopped"); }} />
      </Sample>
      <Sample title="ModelPicker">
        <UI.ModelPicker models={[{id: "fast", label: "Fast", detail: "Quick edits"}, {id: "deep", label: "Deep", detail: "Complex plans"}]}
          value={model()} onChange={id => { model.set(id); status.set(id); }} />
      </Sample>
      <Sample title="AttachmentTray">
        <UI.AttachmentTray files={files()} removeLabel="Remove" retryLabel="Retry" emptyLabel="Drop files here"
          onDrop={e => files.set(e.files.map((f, i) => ({ id: String(i), label: f.name, percent: 100 })))}
          onRemove={id => files.set(files().filter(f => f.id !== id))} />
      </Sample>
      <Sample title="AnswerActionBar"><UI.AnswerActionBar actions={actions} /></Sample>
      <Sample title="ResponseVersions">
        <UI.ResponseVersions index={index()} count={count()} onChange={i => index.set(i)} regenerate={actions[1]!} />
      </Sample>
      <Sample title="FeedbackSheet">
        <Chip label="Give feedback" onPress={() => feedback.set(true)} />
        <UI.FeedbackSheet open={feedback()} title="Was this helpful?" placeholder="Details" submitLabel="Submit"
          choices={[{ id: "yes", label: "Helpful" }, { id: "no", label: "Missed the mark" }]}
          onClose={() => feedback.set(false)} onSubmit={(rating, note) => status.set(rating + " " + note)} />
      </Sample>
      <Sample title="CitationHoverCard"><UI.CitationHoverCard source={sources[0]!} /></Sample>
      <Sample title="LiveAnswer">
        <UI.LiveAnswer markdown="Read the **signal** in your view." streaming={sending()}
          references={{label: "References", sources}} actions={actions} />
      </Sample>
      <Sample title="PlanReview">
        <UI.PlanReview title="Before sending" items={plan()}
          edit={{skip: "Skip", restore: "Include", onChange: item => plan.set([item])}}
          actions={[{id: "run", label: "Approve plan", disabled: !plan()[0]?.title.trim() || plan()[0]?.skipped,
            run: () => plan.set(plan().map(item => ({...item, done: true})))}]} />
      </Sample>
      <Sample title="ContextMeter">
        <UI.ContextMeter label="Context" used={compact() ? 2300 : 8200} limit={9000}
          rows={[{id: "history", label: "Conversation", detail: compact() ? "300 tokens" : "6200 tokens"},
            {id: "files", label: "Files", detail: "2000 tokens"}]}
          actions={[{id: "compact", label: compact() ? "Undo compact" : "Compact", run: () => compact.set(!compact())}]} />
      </Sample>
      <Sample title="RunCost">
        <UI.RunCost label="Run cost" amount="$0.45" budget={{used: 45, limit: 50, label: capped() ? "Paused at 90%" : "Budget $0.50"}}
          actions={[{id: "cap", label: capped() ? "Resume" : "Pause at 90%", run: () => capped.set(!capped())}]} />
      </Sample>
      <Sample title="SourceStack"><UI.SourceStack label="Sources" sources={sources} /></Sample>
    </View>
  );
}

function Runs() {
  const agents = [
    { id: "a", label: "Reviewer", status: done, percent: 100, handoff: "Tester" },
    { id: "b", label: "Tester", status: working, percent: 65 },
  ];
  const selected = signal("");
  const inspect = (id: string) => selected.set(id);
  return (
    <View class="gap-4">
      <Row title="Execution" detail={selected()} />
      <Sample title="ApprovalQueue"><UI.ApprovalQueue runs={agents} onOpen={inspect} /></Sample>
      <Sample title="ParallelAgents"><UI.ParallelAgents agents={agents} onInspect={inspect} /></Sample>
      <Sample title="DelegationTree">
        <UI.DelegationTree format={v => "$" + v.toFixed(2)} root={{ id: "lead", label: "Lead", cost: 0.02,
          children: agents.map(a => ({...a, cost: 0.1})) }} />
      </Sample>
      <Sample title="AgentRunTimeline"><UI.AgentRunTimeline steps={spans} onInspect={inspect} /></Sample>
      <Sample title="TraceView"><UI.TraceView title="Patch preview" spans={[{...spans[0]!, children: spans.slice(1)}]} /></Sample>
      <Sample title="Thinking"><UI.Thinking label="Checking files" active summary="Inspecting the preview limit." /></Sample>
      <Sample title="ThinkingStates"><UI.ThinkingStates label="Reviewing" variant="bars" /></Sample>
      <Sample title="StepLoader"><UI.StepLoader steps={["Read","Edit","Test"]} current={1} done="Done" /></Sample>
      <Sample title="ReasoningTrail">
        <UI.ReasoningTrail label="Activity" steps={agents.map(a => ({ ...a, title: a.label }))} />
      </Sample>
      <Sample title="WebSearch">
        <UI.WebSearch queries={[{ id: "query", label: "NSH state", results: sources }]} answer="Use a signal." />
      </Sample>
      <Sample title="TerminalStream">
        <UI.TerminalStream cwd="~/app" moreLabel="More" tail={2}
          entries={[{ id: "1", command: "nsh test", status: done, lines: ["Bundled", "Running", "All passed"] }]} />
      </Sample>
    </View>
  );
}

export function Library() {
  const group = signal("Chat");
  return (
    <View class="flex-1">
      <View class="flex-row flex-wrap gap-2 border-b border-border bg-card p-3">
        <Each of={["Chat", "Runs", "Tools", "Data", "Team"]} key={name => name}>
          {name => <Chip testID={"group-" + name()} label={name()} active={group() === name()} onPress={() => group.set(name())} />}
        </Each>
      </View>
      <Scroll class="flex-1">
        <View class="mx-auto w-full max-w-2xl gap-4 p-4">
          <If when={group() === "Chat"}><Conversation /></If>
          <If when={group() === "Data"}><Data /></If>
          <If when={group() === "Team"}><Collaboration /></If>
          <If when={group() === "Tools"}><Tools /></If>
          <If when={group() === "Runs"}><Runs /></If>
        </View>
      </Scroll>
    </View>
  );
}
