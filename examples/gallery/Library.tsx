import { Symbols } from "./Symbols.tsx";
import { ControlsSamples } from "./extended/Controls.tsx";
import { PickersSamples } from "./extended/Pickers.tsx";
import { ChartsSamples } from "./extended/Charts.tsx";
import { WorkSamples } from "./extended/Work.tsx";
import { AccountSamples } from "./extended/Account.tsx";
import { EditSamples } from "./extended/Edit.tsx";
import { AgentSamples } from "./extended/Agent.tsx";
import { CanvasSamples } from "./extended/Canvas.tsx";
import { Button } from "nsh/base";
import { DevText as Text, Icon } from "dev-ui";
import { Input } from "../../src/typography.tsx";
import { IconButton } from "../../src/parts.tsx";
import { displayName, isExtended, extendedGroups, groups, inventory, type Group, type ComponentName } from "./inventory.ts";
import { Data, Collaboration } from "./Basics.tsx";
import { cleanup, Clipboard, effect, Scroll, signal, View, windowSize, type ScrollRef } from "nsh";
import { Tools } from "./Tools.tsx";
import { Sample, SampleFilter } from "./Sample.tsx";
import * as UI from "dev-ui";
import { Chip, Row } from "../../src/parts.tsx";

const sources: UI.Citation[] = [
  { id: "docs", label: "NSH guide", quote: "Each view responds to the state it reads.", kind: "web", relevance: 0.96 },
];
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
  const limitOn = signal(true);
  const plan = signal<UI.PlanItem[]>([{id: "test", title: "Check the build", done: false}]);
  const sending = signal(false);
  const model = signal("fast");
  const feedback = signal(false);
  const status = signal("Draft");
  const files = signal<UI.Upload[]>([{ id: "file", label: "index.ts", percent: 82 }]);
  const index = signal(0);
  const versions = signal<UI.ResponseVersion[]>([
    { id: "1", text: "Read state inside the view.", meta: "Draft" },
    { id: "2", text: "Read the signal inside your view.", changed: "signal", meta: "Reviewed" },
  ]);
  const rating = signal<UI.Rating>(null);
  const elapsed = signal(0);
  const playing = signal(false);
  effect(() => {
    if (!playing()) return;
    const timer = setInterval(() => {
      elapsed.set(elapsed() + 1);
      if (elapsed() >= 8) playing.set(false);
    }, 1000);
    cleanup(() => clearInterval(timer));
  });
  const mode = signal("ask");
  const context = signal("project");
  const effort = signal("low");
  const attached = signal<UI.Upload[]>([]);
  const copy: UI.CopyAction = {
    label: "Copy", copied: "Copied", failed: "Copy failed",
    async write(text) { if (await Clipboard.writeText(text) === "failed") throw new Error("Clipboard unavailable"); },
  };
  const regenerate: UI.Action = {
    id: "retry", label: "Regenerate", icon: "refresh-cw", run() {
      const id = String(versions().length + 1);
      versions.set([...versions(), { id, text: "Use a signal to keep the view up to date.", changed: "up to date", meta: "Revision " + id }]);
      index.set(versions().length - 1);
      rating.set(null);
    },
  };
  const metrics = (speed: number, quality: number, cost: number) =>
    [{ label: "Speed", score: speed }, { label: "Quality", score: quality }, { label: "Cost", score: cost }];
  return (
    <View class="gap-4">
      <Row title="Conversation" detail={status()} />
      <Sample title="Composer">
        <UI.Composer text={input()} placeholder="Describe a task" sendLabel="Send" stopLabel="Stop" running={sending()}
          modes={{label: "Mode", value: mode(), onChange: mode.set, choices: [
            {id: "ask", label: "Ask"}, {id: "edit", label: "Edit"}, {id: "plan", label: "Plan"},
          ]}}
          contexts={{label: "Working on", value: context(), onChange: context.set, choices: [
            {id: "project", label: "Project", icon: "folder"}, {id: "file", label: "preview.ts", icon: "file-code"},
          ]}}
          dictation={{startLabel: "Dictate", listeningLabel: "Listening", cancelLabel: "Cancel", doneLabel: "Done",
            onStart: () => input.set("Summarize this review"), onFinish: () => {}}}
          tools={[{id: "attach", icon: "paperclip", label: "Attach", disabled: !!attached().length,
            run: () => attached.set([{id: "file", label: "sample.ts", percent: 65, error: "Upload interrupted"}])}]}
          attachments={!attached().length ? undefined : {
            files: attached(), removeLabel: "Detach", retryLabel: "Retry", emptyLabel: "Attach a sample",
            onRemove: () => attached.set([]), onRetry: () => attached.set([{id: "file", label: "sample.ts", percent: 100}]),
          }}
          onChange={input.set} onSend={text => { status.set(text); sending.set(true); input.set(""); attached.set([]); }}
          onStop={() => { sending.set(false); status.set("Stopped"); }} />
      </Sample>
      <Sample title="ModelPicker">
        <UI.ModelPicker models={[
          {id: "fast", label: "Fast", icon: "zap", detail: "Quick edits", metrics: metrics(5, 3, 1)},
          {id: "deep", label: "Deep", detail: "Complex plans", metrics: metrics(3, 5, 4)},
        ]} effort={{label: "Thinking", value: effort(), onChange: effort.set,
          choices: [{id: "low", label: "Low"}, {id: "high", label: "High"}]}}
          note={model() === "deep" ? "Deep selected" : undefined} value={model()} onChange={model.set} />
      </Sample>
      <Sample title="AttachmentTray">
        <UI.AttachmentTray files={files()} removeLabel="Remove" retryLabel="Retry" emptyLabel="Drop files here"
          onDrop={e => files.set(e.files.map((f, i) => ({ id: String(i), label: f.name, percent: 100 })))}
          onRemove={id => files.set(files().filter(f => f.id !== id))} />
      </Sample>
      <Sample title="AnswerActionBar">
        <UI.AnswerActionBar text={versions()[index()]!.text} copy={copy} actions={[regenerate]} streaming={sending()}
          rating={{value: rating(), positive: "Good answer", negative: "Bad answer", onChange: rating.set,
            reasons: [{id: "brief", label: "Too long", run: () => status.set("Shorter answers requested")}]}}
          playback={{playing: playing(), play: "Listen", pause: "Pause", elapsed: elapsed(), duration: 8,
            onToggle: () => { if (elapsed() === 8) elapsed.set(0); playing.set(!playing()); }}} />
      </Sample>
      <Sample title="ResponseVersions">
        <UI.ResponseVersions index={index()} versions={versions()} onChange={i => { index.set(i); rating.set(null); }}
          copy={copy} streaming={sending()} regenerate={regenerate} />
      </Sample>
      <Sample title="FeedbackSheet">
        <Chip label="Give feedback" onPress={() => feedback.set(true)} />
        <UI.FeedbackSheet open={feedback()} title="Was this helpful?" placeholder="Details" submitLabel="Submit"
          choices={[{ id: "yes", label: "Helpful" }, { id: "no", label: "Missed the mark" }]}
          onClose={() => feedback.set(false)} onSubmit={(rating, note) => status.set(rating + " " + note)} />
      </Sample>
      <Sample title="CitationHoverCard"><UI.CitationHoverCard source={sources[0]!} /></Sample>
      <Sample title="LiveAnswer">
        <UI.LiveAnswer markdown="Read the **signal** in your view [1]." streaming={sending()}
          references={{label: "References", sources}} controls={{copy}}
          followUps={[{id: "example", label: "Show a code example", run: () => input.set("Show a code example")}]} />
      </Sample>
      <Sample title="PlanReview">
        <UI.PlanReview title="Before sending" items={plan()}
          edit={{skip: "Skip", restore: "Include", onChange: item => plan.set([item])}}
          actions={[{id: "run", label: "Approve plan", disabled: !plan()[0]?.title.trim() || plan()[0]?.skipped,
            run: () => plan.set(plan().map(item => ({...item, done: true})))}]} />
      </Sample>
      <Sample title="ContextMeter">
        <UI.ContextMeter label="Context" limit={9000}
          parts={[{id: "history", label: "Conversation", tokens: compact() ? 300 : 6200, items: [compact() ? "1 summary" : "20 messages"]},
            {id: "files", label: "Files", tokens: 2000, items: ["App.tsx", "preview.ts"]}]}
          warning={compact() ? undefined : "Context almost full"}
          actions={[{id: "compact", label: compact() ? "Undo compact" : "Compact", run: () => compact.set(!compact())}]} />
      </Sample>
      <Sample title="RunCost">
        <UI.RunCost label="Run cost" amount="$0.45" budget={{used: 45, limit: 50, label: capped() ? "Paused at 90%" : "Budget $0.50"}}
          cap={{percent: 90, enabled: limitOn(), label: "Pause at 90%", onChange: v => limitOn.set(v)}}
          status={capped() ? {state: "paused", label: "Paused"} : {state: "working", label: "Running"}}
          rows={[{id: "compute", label: "Compute", detail: "$0.30"}, {id: "storage", label: "Storage", detail: "$0.15"}]}
          actions={[{id: "toggle", icon: capped() ? "play" : "pause", label: capped() ? "Resume" : "Pause", run: () => capped.set(!capped())}]} />
      </Sample>
      <Sample title="SourceStack"><UI.SourceStack label="Sources" sources={[...sources, { id: "example", kind: "file", label: "App.tsx",
          icon: "file-code", quote: "The view reads <mark>count()</mark>.", relevance: 0.84 }]}
          filters={[{id: "file", label: "Files"}, {id: "web", label: "Web"}]} /></Sample>
    </View>
  );
}

function Runs() {
  const paused = signal(false);
  const approved = signal(false);
  const cursor = signal<number | undefined>(undefined);
  const progress = signal(1);
  const agents = [
    { id: "a", label: "Reviewer", status: done, percent: 100, handoff: "Tester", log: [{id: "1", label: "Patch ready for tests"}] },
    { id: "b", label: "Tester", status: working, percent: 65 },
  ];
  const selected = signal("");
  const gate = signal("");
  const scope = signal(["read"]);
  const duration = signal("once");
  const stopped = signal(false);
  const notice = signal(true);
  const inspect = (id: string) => selected.set(id);
  return (
    <View class="gap-4">
      <Row title="Execution" detail={selected()} />
      <Sample title="StatusPill">
        <View class="flex-row flex-wrap gap-2">
          <UI.StatusPill state="working" label="Reviewing" meta="3 / 5" file="App.tsx" progress={60}
            action={{id: "show", label: "Open review", icon: "file-diff", run: () => inspect("Review App.tsx")}} />
          <UI.StatusPill state="completed" label="Passed" />
          <UI.StatusPill state="failed" label="Timed out" />
        </View>
      </Sample>
      <Sample title="PermissionGate">
        <UI.PermissionGate title="Review the patch?" description="Choose what the reviewer may do in this project." busy={false}
          scopes={[
            { id: "read", label: "Read files", checked: scope().includes("read") },
            { id: "edit", label: "Suggest changes", risk: "Writes a draft", checked: scope().includes("edit") },
          ]}
          durations={[{id: "once", label: "Just once"}, {id: "session", label: "This session"}]}
          duration={duration()} onDurationChange={id => duration.set(id)}
          onScopeChange={(id, yes) => scope.set(yes ? [...scope(), id] : scope().filter(x => x !== id))}
          rejectLabel="Deny" approveLabel="Allow" onReject={() => gate.set("Denied")}
          onApprove={d => gate.set("Allowed " + d.scopes.join(", ") + " · " + d.duration)}
          result={gate() ? { label: gate(), actions: [
            {id: "reset", label: gate() === "Denied" ? "Review again" : "Revoke", icon: "rotate-ccw", run: () => gate.set("")},
          ]} : undefined} />
      </Sample>
      <Sample title="Toast">
        <If when={notice()} else={<Chip label="Show toast" onPress={() => notice.set(true)} />}>
          <UI.Toast notice={{id: "index", label: stopped() ? "Indexing stopped" : "Indexing docs",
            icon: "book-open", tone: stopped() ? "stopped" : "working", progress: 70,
            stop: {id: "stop", label: "Stop indexing", run: () => stopped.set(true)},
            action: stopped() ? {id: "again", label: "Retry indexing", icon: "rotate-ccw", run: () => stopped.set(false)} : undefined,
            timeline: {label: "Index steps", steps: [
              {id: "read", title: "Read 120 documents", status: done},
              {id: "save", title: "Save index", status: stopped() ? {state: "paused", label: "Paused"} : working},
            ]},
          }}
            dismissLabel="Dismiss" onDismiss={() => notice.set(false)} />
        </If>
      </Sample>
      <Sample title="ApprovalQueue">
        <UI.ApprovalQueue labels={{needs: "Needs review", running: "In progress", done: "Complete"}}
          runs={[...agents, {id: "deploy", label: "Publish preview", agent: "Ada",
            status: approved() ? done : {state: "waiting", label: "Pending"},
            action: approved() ? undefined : {id: "allow", label: "Approve", run: () => approved.set(true)}}]}
          onOpen={inspect} />
      </Sample>
      <Sample title="ParallelAgents">
        <UI.ParallelAgents title="Review team" agents={agents.map(a => paused() && a.id === "b"
          ? { ...a, status: {state: "paused", label: "Paused"} } : a)} onInspect={inspect}
          controls={[{id: "toggle", icon: paused() ? "play" : "pause", label: paused() ? "Resume all" : "Pause all", run: () => paused.set(!paused())}]} />
      </Sample>
      <Sample title="DelegationTree">
        <UI.DelegationTree format={v => "$" + v.toFixed(2)} root={{ id: "lead", label: "Lead", cost: 0.02,
          children: agents.map(a => ({...a, cost: 0.1})) }} />
      </Sample>
      <Sample title="AgentRunTimeline">
        <UI.AgentRunTimeline steps={spans} time={cursor()} onInspect={inspect} />
        <Chip label={cursor() === undefined ? "Inspect at 2 s" : "Full run"} onPress={() => cursor.set(cursor() === undefined ? 2 : undefined)} />
      </Sample>
      <Sample title="TraceView"><UI.TraceView title="Patch preview" spans={[{...spans[0]!, children: spans.slice(1)}]} /></Sample>
      <Sample title="Thinking"><UI.Thinking label="Checking files" active summary="Inspecting the preview limit." /></Sample>
      <Sample title="ThinkingStates">
        <Each of={["bars", "dots", "spinner", "pulse", "scan", "stars"] as const} key={v => v}>
          {variant => <UI.ThinkingStates label={variant()} variant={variant()} />}
        </Each>
      </Sample>
      <Sample title="StepLoader">
        <UI.StepLoader steps={["Read","Edit","Test"]} current={progress()} done="Ready" />
        <Chip label="Advance" onPress={() => progress.set((progress() + 1) % 4)} />
      </Sample>
      <Sample title="ReasoningTrail">
        <UI.ReasoningTrail label="Activity" steps={agents.map(a => ({ ...a, title: a.label }))}
          labels={{plan: "Plan", notes: "Notes", sources: "Sources", edits: "Edits"}} sources={sources}
          notes={[{id: "change", label: "Limit preview to one page"}]} edits={[{id: "file", label: "src/preview.ts"}]} />
      </Sample>
      <Sample title="WebSearch">
        <UI.WebSearch title="Search history" sources={sources} sourceLabel="Read"
          queries={[{ id: "query", label: "NSH state", results: sources, status: done, detail: "Read one page" },
            {id: "retry", label: "State API v2", results: []}]} empty="No results" answer="Use a signal [1]." />
      </Sample>
      <Sample title="TerminalStream">
        <UI.TerminalStream cwd="~/app" moreLabel="More" lessLabel="Less" tail={2}
          entries={[{ id: "hint", kind: "note", label: "Checking the gallery" },
            {id: "file", kind: "edit", label: "App.tsx", detail: "One edit"},
            { id: "1", command: "nsh test", status: done, lines: ["Bundled", "Running", {text: "All passed", tone: "ok"}] }]} />
      </Sample>
    </View>
  );
}

export function Library() {
  const group = signal<Group>(groups[0]);
  const query = signal("");
  const symbols = signal(false);
  const selection = signal<ComponentName | null>(null);
  const wide = () => windowSize().width >= 850;
  const keyword = () => query().toLowerCase().replace(/[\s_-]/g, "");
  const results = () => inventory.filter(item => item.name.toLowerCase().includes(keyword()));
  let content: ScrollRef | undefined;
  let menu: ScrollRef | undefined;
  function navigate(next: Group, name: ComponentName | null = null) {
    query.set("");
    symbols.set(false);
    group.set(next);
    selection.set(name);
    content?.scrollTo({ y: 0, animated: false });
  }
  function Item(p: { name: ComponentName; section: Group }) {
    const active = () => selection() === p.name;
    return (
      <Button testID={"pick-" + p.name} selected={active()} accessibilityLabel={displayName(p.name)}
        class="min-h-9 justify-center rounded-lg px-3 hover:bg-muted selected:bg-primary/10 focus-visible:ring-2"
        onPress={() => navigate(p.section, p.name)}>
        <Text class={active() ? "text-sm font-semibold text-primary" : "text-sm text-muted-foreground"}>{displayName(p.name)}</Text>
      </Button>
    );
  }
  return (
    <View class={wide() ? "flex-1 flex-row" : "flex-1"}>
      <View class={wide() ? "w-64 gap-4 border-r border-border bg-card px-4 pt-6" : "gap-2 border-b border-border bg-card p-2"}>
        <If when={wide()}>
          <View class="flex-row items-center justify-between">
            <Text role="header" class="text-lg font-semibold text-foreground" style={{ letterSpacing: -0.4 }}>Components</Text>
            <Text class="rounded-md bg-muted px-2 py-1 text-xs tabular-nums text-muted-foreground">{inventory.length}</Text>
          </View>
        </If>
        <View class={wide() ? "gap-2" : "flex-row items-center gap-2"}>
          <Button testID="type-icons" accessibilityLabel="Type & icons" selected={symbols()}
            class="h-11 min-w-11 flex-row items-center justify-center gap-2 rounded-lg border border-border hover:bg-muted selected:bg-primary/10 focus-visible:ring-2"
            onPress={() => {
              symbols.set(!symbols());
              query.set("");
              content?.scrollTo({y: 0, animated: false});
            }}>
            <Icon name="type" size={18} class={symbols() ? "text-primary" : "text-muted-foreground"} />
            <If when={wide()}><Text class="text-sm font-semibold text-foreground">Type & icons</Text></If>
          </Button>
          <View class={`flex-row items-center gap-2 rounded-lg border border-border bg-background pl-3 focus-within:border-primary ${wide() ? "" : "flex-1"}`}>
            <Icon name="search" class="text-muted-foreground" />
            <Input testID="find-component" class="h-10 flex-1 text-sm text-foreground" placeholder="Find a component" accessibilityLabel="Find a component"
              value={query()} onChange={e => query.set(e.value)}
              onSubmit={() => { const first = results()[0]; if (first) navigate(first.group, first.name); }} />
            <If when={query()}><IconButton compact label="Clear search" icon="x" onPress={() => query.set("")} /></If>
          </View>
        </View>
        <If when={keyword()} else={
          <Scroll ref={node => { menu = node; }} horizontal={!wide()} scrollbar={wide()} class={wide() ? "flex-1" : "h-11"}>
            <View class={wide() ? "gap-1 pb-5" : "flex-row items-center gap-1"}>
              <Each of={groups} key={g => g.id}>
                {g => {
                  const active = () => !symbols() && g().id === group().id;
                  return (
                    <View class={wide() ? "gap-1" : "shrink-0"}
                      onLayout={({bounds}) => {
                        if (active() && !wide()) {
                          menu?.scrollTo({ x: Math.max(0, bounds.origin.x - 64), animated: false });
                        }
                      }}>
                      <If when={wide() && g().id === extendedGroups[0].id}>
                        <Text class="mt-3 border-t border-border px-2 py-2 text-xs font-semibold text-muted-foreground">Extended</Text>
                      </If>
                      <Button testID={"group-" + g().id} accessibilityLabel={g().label} selected={active()}
                        class="h-10 flex-row items-center justify-center gap-2 rounded-lg px-2 hover:bg-muted selected:bg-muted"
                        onPress={() => navigate(g())}>
                        <If when={wide()}><Icon name={g().icon} class={active() ? "text-primary" : "text-muted-foreground"} /></If>
                        <Text class={`text-sm font-semibold ${wide() ? "flex-1" : ""} ${active() ? "text-primary" : "text-foreground"}`}>
                          {wide() ? g().label : g().id}
                        </Text>
                        <If when={wide()}><Text class="text-xs tabular-nums text-muted-foreground">{g().items.length}</Text></If>
                      </Button>
                      <If when={wide() && active()}>
                        <View class="ml-4 gap-0.5 border-l border-border pl-1">
                          <Each of={g().items} key={name => name}>
                            {name => <Item name={name()} section={g()} />}
                          </Each>
                        </View>
                      </If>
                    </View>
                  );
                }}
              </Each>
            </View>
          </Scroll>
        }>
          <Scroll class={wide() ? "flex-1" : "h-32"}>
            <If when={!results().length}><Text class="p-2 text-sm text-muted-foreground">No matching components</Text></If>
            <Each of={results()} key={item => item.name}>
              {item => <Item name={item().name} section={item().group} />}
            </Each>
          </Scroll>
        </If>
      </View>
      <Scroll ref={ref => { content = ref; }} class="flex-1">
        <View class={wide() ? "mx-auto w-full max-w-3xl gap-3 p-7" : "gap-3 p-3"}>
          <If when={symbols()} else={
            <View class="gap-3">
              <If when={isExtended(group()) && !selection()}>
                <View class="flex-row items-center gap-2">
                  <Icon name={group().icon} class="text-primary" size={18} />
                  <Text class="flex-1 text-sm font-semibold text-foreground">{group().label}</Text>
                  <Text class="font-mono text-xs text-muted-foreground">dev-ui/extended</Text>
                </View>
              </If>
              <If when={selection()}>{name =>
                <View class="flex-row flex-wrap items-center justify-between gap-2">
                  <Chip quiet icon="arrow-left" label={group().label} onPress={() => navigate(group())} />
                  <Text class="font-mono text-xs text-muted-foreground">{isExtended(group()) ? "dev-ui/extended" : "dev-ui"}</Text>
                </View>
              }</If>
              <SampleFilter.Provider value={selection}>
                <If when={group().id === "Chat"}><Conversation /></If>
                <If when={group().id === "Data"}><Data /></If>
                <If when={group().id === "Team"}><Collaboration /></If>
                <If when={group().id === "Tools"}><Tools /></If>
                <If when={group().id === "Runs"}><Runs /></If>
                <If when={group().id === "Controls"}><ControlsSamples /></If>
                <If when={group().id === "Pickers"}><PickersSamples /></If>
                <If when={group().id === "Charts"}><ChartsSamples /></If>
                <If when={group().id === "Work"}><WorkSamples /></If>
                <If when={group().id === "Account"}><AccountSamples /></If>
                <If when={group().id === "Edit"}><EditSamples /></If>
                <If when={group().id === "Agent"}><AgentSamples /></If>
                <If when={group().id === "Canvas"}><CanvasSamples /></If>
              </SampleFilter.Provider>
            </View>}>
            <Symbols />
          </If>
        </View>
      </Scroll>
    </View>
  );
}
