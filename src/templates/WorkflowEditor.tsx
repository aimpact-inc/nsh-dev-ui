import { computed, Scroll, signal, View, windowSize } from "nsh";
import { Text, Input } from "nsh-design/typography";
import { Icon } from "nsh-design/icons";
import { Chip, IconButton, Row } from "../parts.tsx";
import {
  AgentAvatar, CodeBlock, ContextMeter, DiffViewer, FileChange, LiveAnswer, PermissionGate,
  RunCost, RunDrawer, StatusPill, StepTimeline, ToolCall, Workflow,
} from "../index.ts";
import {
  execute, fields, flowText, inputsAfter, insertStep, layers, layout, positionKey, removeStep, reviewFlow, stepOptions,
  type Condition, type Execution, type Field, type FlowText, type Graph, type Outcome, type Scenario, type StepType,
} from "./flow.ts";
import { Action, labels } from "./Toolbar.tsx";

/**
 * Every string of the editor. The sample graph and the first run are seeded from it at mount,
 * so a host that changes the language has to mount the editor again.
 */
export interface WorkflowLabels extends FlowText {
  zoom: { fit: string; zoomIn: string; zoomOut: string };
  fields: Record<Field, string>;
  stepTypes: Record<StepType, string>;
  conditions: Record<Condition, string>;
  scenarios: Record<Scenario, string>;
  drawer: { steps: string; log: string; data: string };
  editStep: string; restore: (version: number) => string; redoEdit: string; runLog: string;
  draft: string; runDraft: string; replay: string;
  stepName: string; rename: string; insertAfter: string; removeStep: string; input: string; runWhen: string;
  run: (number: number) => string;
  agentRun: (number: number) => string;
  unrunChanges: string; unrunDetail: string;
  codeAnswer: string; docsAnswer: string; docsSample: string;
  approveTitle: string; approveDescription: (file: string) => string; approve: string; reject: string;
  testInput: string; testInputDetail: string;
  testTool: string; testFailed: string; testPassed: string; retry: string;
  cancelled: string;
  history: string; context: string; runCost: string;
}

const english: WorkflowLabels = {
  ...flowText,
  zoom: labels,
  fields,
  stepTypes: {action: stepOptions.action.title, format: stepOptions.format.title, notify: stepOptions.notify.title},
  conditions: {always: "Always", code: "Code only", docs: "Docs only"},
  scenarios: {code: "Code change", docs: "Docs only", failure: "Failing test"},
  drawer: {steps: "Steps", log: "Log", data: "Data"},
  editStep: "Edit step", restore: version => "Restore v" + version, redoEdit: "Redo edit", runLog: "Run log",
  draft: "Draft", runDraft: "Run draft", replay: "Replay",
  stepName: "Step name", rename: "Rename", insertAfter: "Insert after", removeStep: "Remove step",
  input: "Input", runWhen: "Run when",
  run: number => "Run " + number,
  agentRun: number => "Ada   /   Run " + number,
  unrunChanges: "Unrun changes", unrunDetail: "Run this draft before approving it.",
  codeAnswer: "Raise the preview limit to **25 items** so reviewers can see the entire first page.",
  docsAnswer: "Document the **25 item** preview limit.",
  docsSample: "Preview up to 10 items.",
  approveTitle: "Apply this change?", approveDescription: file => "Only " + file + " will change in this demo.",
  approve: "Approve", reject: "Reject",
  testInput: "Test input", testInputDetail: "Choose the pull request for the next local run.",
  testTool: "Test", testFailed: "Failed", testPassed: "Passed", retry: "Retry with fixed input",
  cancelled: "Review cancelled.",
  history: "Run history", context: "Context", runCost: "Run cost",
};

const scenarios = ["code", "docs", "failure"] as const;
const conditions = ["always", "code", "docs"] as const;

function timeline(run: Execution) {
  return layers(run.graph).flat().map(step => {
    const result = run.results[step.id]!;
    return {id: step.id, title: step.title, status: {state: result.state, label: result.caption}, detail: result.caption};
  });
}

export function WorkflowEditor(p: { labels?: WorkflowLabels }) {
  const text = () => p.labels ?? english;
  const initial: Graph = {...reviewFlow, steps: reviewFlow.steps.map(
    step => ({...step, title: text().steps[step.id as keyof FlowText["steps"]]}))};
  const side = () => windowSize().width >= 940;
  const compact = () => windowSize().width - (side() ? 384 : 0) < 804;
  const graph = signal<Graph>(initial);
  const versions = signal<Graph[]>([]);
  const future = signal<Graph[]>([]);
  const selected = signal("gate");
  const title = signal("");
  const editing = signal(false);
  const kind = signal<StepType>("action");
  const input = signal<Field>("author");
  const condition = signal<Condition>("always");
  const scenario = signal<Scenario>("code");
  const playing = signal(execute(initial, 128, "code", "pending", text()));
  const history = signal<Execution[]>([]);
  const showLog = signal(false);
  const chosen = signal<number | undefined>();
  const inspected = signal("");
  const fit = signal(0);
  let serial = 0;
  const run = () => playing().number;
  const outcome = () => playing().outcome;
  const draft = () => playing().graph.steps !== graph().steps || playing().graph.links !== graph().links;
  const nodes = computed(() => layout(graph(), playing(), compact(), text()));
  const edges = computed(() => graph().links.map(e => {
    if (!compact()) return e;
    const a = nodes().find(n => n.id === e.from)!;
    const b = nodes().find(n => n.id === e.to)!;
    return {...e, axis: Math.abs(b.y - a.y) >= 66 ? "vertical" as const : "horizontal" as const};
  }));
  const current = () => nodes().find(n => n.id === selected()) ?? nodes()[0]!;
  const definition = () => graph().steps.find(s => s.id === current().id)!;
  const custom = () => definition().custom;
  const viewed = () => history().find(item => item.number === chosen()) ?? playing();
  const stepOutput = () => viewed().results[inspected()]?.output;
  const changedFile = () => playing().input.file;
  const docs = () => playing().scenario === "docs";
  const before = () => docs() ? text().docsSample : "const limit = 10;\nreturn items.slice(0, limit);";
  const after = () => before().replace("10", "25");

  function select(id: string) {
    selected.set(id);
    title.set("");
    input.set("author");
    condition.set("always");
  }
  function commit(next: Graph, refit = false) {
    versions.set([...versions().slice(-19), graph()]);
    future.set([]);
    graph.set(next);
    if (refit) fit.set(fit() + 1);
  }
  function restore(back: boolean) {
    const source = back ? versions : future;
    const target = back ? future : versions;
    const snapshot = source().at(-1);
    if (!snapshot) return;
    target.set([...target(), graph()]);
    source.set(source().slice(0, -1));
    graph.set(snapshot);
    select(snapshot.steps.some(s => s.id === selected()) ? selected() : "gate");
    fit.set(fit() + 1);
  }
  function editStep(insert: boolean) {
    const value = title().trim();
    if (!value) return;
    if (insert) {
      const id = "step-" + ++serial;
      const field = inputsAfter(graph(), selected()).includes(input()) ? input() : "request";
      commit(insertStep(graph(), selected(), id, value, {kind: kind(), input: field, condition: condition()}), true);
      select(id);
    } else if (value !== current().title) {
      commit({...graph(), steps: graph().steps.map(n => n.id === selected() ? {...n, title: value} : n)});
    }
    title.set("");
    editing.set(false);
  }
  function remove() {
    if (!custom()) return;
    const parent = graph().links.find(e => e.to === selected())?.from ?? "gate";
    commit(removeStep(graph(), selected()), true);
    select(parent);
    editing.set(false);
  }
  function restart() {
    history.set([playing(), ...history()].slice(0, 12));
    playing.set(execute(graph(), run() + 1, scenario(), "pending", text()));
    select(outcome() === "failed" ? "check" : "gate");
    chosen.set(undefined);
    inspected.set("");
    editing.set(false);
  }
  function decide(approved: boolean) {
    if (outcome() !== "pending" || draft()) return;
    playing.set(execute(playing().graph, run(), playing().scenario, approved ? "approved" : "rejected", text()));
  }
  function inspectStep(id: string) {
    inspected.set(id);
    if (viewed() === playing() && graph().steps.some(step => step.id === id)) select(id);
  }
  function StepEditor() {
    return (
      <View class="gap-2 border-b border-border bg-card p-3">
        <View class="flex-row flex-wrap items-center gap-1">
          <Input testID="step-title" placeholder={text().stepName} accessibilityLabel={text().stepName} value={title()} maxLength={64}
            onChange={e => title.set(e.value)} class="h-11 min-w-28 flex-1 rounded-lg bg-muted px-3 text-sm text-foreground" />
          <Action id="rename" icon="pencil" text={text().rename} compact={compact()} disabled={!title().trim()} onPress={() => editStep(false)} />
          <Action id="insert" icon="plus" primary text={text().insertAfter} disabled={!title().trim()} onPress={() => editStep(true)} />
          <If when={custom()}><Action id="remove-step" icon="trash-2" text={text().removeStep} compact onPress={remove} /></If>
        </View>
        <View class="flex-row flex-wrap items-center gap-1">
          <Each of={Object.keys(stepOptions) as StepType[]} key={key => key}>
            {key => <Chip label={text().stepTypes[key()]} icon={stepOptions[key()].icon} active={kind() === key()}
              quiet onPress={() => kind.set(key())} />}
          </Each>
        </View>
        <View class="flex-row flex-wrap items-center gap-1">
          <Text class="mr-1 text-xs font-medium text-muted-foreground">{text().input}</Text>
          <Each of={inputsAfter(graph(), selected())} key={field => field}>
            {field => <Chip label={text().fields[field()]} quiet active={input() === field()} onPress={() => input.set(field())} />}
          </Each>
        </View>
        <View class="flex-row flex-wrap items-center gap-1">
          <Text class="mr-1 text-xs font-medium text-muted-foreground">{text().runWhen}</Text>
          <Each of={conditions} key={rule => rule}>
            {rule => <Chip label={text().conditions[rule()]} quiet active={condition() === rule()} onPress={() => condition.set(rule())} />}
          </Each>
        </View>
      </View>
    );
  }

  function ExecutionLog() {
    return (
      <View class="gap-2 p-3">
        <View class="flex-row flex-wrap gap-2">
          <Each of={[playing(), ...history()]} key={r => r.number}>
            {r => <Chip label={"#" + r().number} active={viewed().number === r().number}
              onPress={() => { chosen.set(r().number); inspected.set(""); }} />}
          </Each>
        </View>
        <RunDrawer defaultOpen title={text().run(viewed().number)} labels={text().drawer}
          status={{label: text().outcomes[viewed().outcome], state: viewed().outcome === "pending" ? "waiting" : viewed().outcome === "approved" ? "completed" : "failed"}}
          steps={timeline(viewed())} onStep={step => inspectStep(step.id)}
          log={[text().run(viewed().number) + " · " + text().outcomes[viewed().outcome],
            ...timeline(viewed()).map(s => s.title + " · " + s.status.label),
            ...history().map(r => text().run(r.number) + " " + text().outcomes[r.outcome])].join("\n")}
          data={JSON.stringify({input: viewed().input, result: viewed().outcome, outputs: viewed().results, edges: viewed().graph.links}, null, 2)} />
        <If when={stepOutput()}>{output => <Text class="text-sm text-foreground">{output()}</Text>}</If>
      </View>
    );
  }

  function Inspector() {
    return (
      <View class="gap-5 p-5">
        <View class="flex-row items-center gap-3">
          <AgentAvatar initials="A" name="Ada" icon="bot" />
          <View class="flex-1 gap-1">
            <Text class="text-xs font-medium text-muted-foreground">{text().agentRun(run())}</Text>
            <Text testID="inspector" class="text-lg font-semibold leading-6 text-foreground" style={{letterSpacing: -0.4}}>{current().title}</Text>
          </View>
          <StatusPill label={current().caption} state={current().state} />
        </View>
        <If when={draft()}>
          <Row title={text().unrunChanges} detail={text().unrunDetail} icon="circle-dashed" iconClass="text-warning" />
        </If>
        <If when={selected() === "gate"}>
          <LiveAnswer markdown={docs() ? text().docsAnswer : text().codeAnswer} streaming={false} />
          <FileChange path={changedFile()} added={1} removed={1} />
          <DiffViewer height={84} testID="diff" before={before()} after={after()} language={docs() ? "markdown" : "typescript"} />
          <If when={outcome() === "pending" && !draft()}>
            <PermissionGate testID="decision" title={text().approveTitle} description={text().approveDescription(changedFile())}
              approveLabel={text().approve} rejectLabel={text().reject} busy={false} onApprove={() => decide(true)} onReject={() => decide(false)} />
          </If>
          <If when={outcome() === "failed"}><Row icon="circle-alert" title={text().resolveChecks} /></If>
        </If>
        <If when={selected() === "start"}>
          <Row title={text().testInput} detail={text().testInputDetail} icon="git-pull-request" />
          <Each of={scenarios} key={s => s}>
            {s => <Chip label={text().scenarios[s()]} active={s() === scenario()} onPress={() => scenario.set(s())} />}
          </Each>
        </If>
        <If when={selected() === "scan"}>
          <CodeBlock language={docs() ? "markdown" : "typescript"} code={after()} />
        </If>
        <If when={selected() === "check"}>
          <ToolCall testID="tests" name={text().testTool} input="preview.test.ts" output={playing().results.check!.output}
            status={{state: current().state, label: outcome() === "failed" ? text().testFailed : text().testPassed}} />
          <If when={outcome() === "failed"}>
            <Chip label={text().retry} icon="rotate-ccw" onPress={() => { scenario.set("code"); restart(); }} />
          </If>
        </If>
        <If when={selected() === "send"}>
          <Text class="text-sm text-foreground">{outcome() === "rejected" ? text().cancelled : playing().results.send!.output}</Text>
        </If>
        <If when={custom()}>{config =>
          <View class="gap-3">
            <Row title={text().stepTypes[config().kind]} icon={stepOptions[config().kind].icon}
              detail={text().conditions[config().condition]} />
            <Row title={text().fields[config().input]} icon="database"
              detail={config().input === "decision" ? text().outcomes[playing().input.decision as Outcome] : playing().input[config().input]} />
            <If when={playing().results[current().id]?.output}>{output =>
              <Text testID="step-output" class="rounded-lg bg-muted p-3 font-mono text-xs text-foreground">{output()}</Text>
            }</If>
          </View>
        }</If>
        <View class="gap-3 border-t border-border pt-4">
          <View class="flex-row items-center gap-2">
            <Icon name="history" class="text-muted-foreground" size={17} />
            <Text class="flex-1 text-sm font-semibold text-foreground">{text().history}</Text>
            <IconButton compact icon="settings-2" label={text().testInput} onPress={() => select("start")} />
          </View>
          <StepTimeline label={text().history} steps={timeline(playing())} onStep={step => {
            if (graph().steps.some(s => s.id === step.id)) select(step.id);
            else {showLog.set(true); inspectStep(step.id);}
          }} />
          <ContextMeter label={text().context} used={8192} limit={32000} />
          <RunCost label={text().runCost} detail="USD" amount="$0.032" />
        </View>
      </View>
    );
  }

  return (
    <View class={side() ? "flex-1 flex-row" : "flex-1"}>
      <View class="flex-1">
        <View class="flex-row flex-wrap items-center gap-1 border-b border-border bg-card px-3 py-2">
          <Action id="edit-flow" icon="square-pen" compact={compact()} text={text().editStep} active={editing()}
            onPress={() => { editing.set(!editing()); showLog.set(false); title.set(""); }} />
          <Action id="version" icon="history" compact={compact()} text={text().restore(versions().length)}
            disabled={!versions().length} onPress={() => restore(true)} />
          <If when={future().length}>
            <Action id="redo-flow" icon="redo-2" compact text={text().redoEdit} onPress={() => restore(false)} />
          </If>
          <Action id="run-log" icon="list" compact={compact()} text={text().runLog} active={showLog()} onPress={() => { showLog.set(!showLog()); editing.set(false); }} />
          <View class="flex-1" />
          <If when={draft() && !compact()}><Text class="text-xs font-medium text-warning">{text().draft}</Text></If>
          <Action id="restart" icon="play" primary text={draft() ? text().runDraft : text().replay} onPress={restart} />
        </View>
        <If when={side() && editing()}><StepEditor /></If>
        <Workflow testID="flow" labels={text().zoom} nodes={nodes()} edges={edges()} selected={selected()}
          fitKey={String(fit()) + String(compact())} onSelect={select}
          onMove={(id, point) => commit({...graph(), positions: {...graph().positions, [positionKey(id, compact())]: point}})} />
        <If when={side() && showLog()}>
          <Scroll class="h-60 border-t border-border bg-card"><ExecutionLog /></Scroll>
        </If>
      </View>
      <Scroll class={side() ? "w-96 border-l border-border bg-card" : "flex-1 border-t border-border bg-card"}>
        <If when={!side() && editing()} else={
          <If when={!side() && showLog()} else={<Inspector />}><ExecutionLog /></If>
        }>
          <StepEditor />
        </If>
      </Scroll>
    </View>
  );
}
