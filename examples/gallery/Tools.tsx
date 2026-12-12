import { signal, View } from "nsh";
import * as UI from "dev-ui";
import { Row } from "../../src/parts.tsx";
import { Sample, SampleFilter } from "./Sample.tsx";

export function Tools() {
  const filter = SampleFilter();
  const message = signal("No action yet");
  const notify = (value: string) => message.set(value);
  const tools = [{ id: "select", label: "Select", icon: "mouse-pointer-2" }, { id: "note", label: "Sticky note", icon: "sticky-note" }] as const;
  const current = signal("select");
  const zoom = signal(1);
  const notices = signal<UI.Notice[]>([{id: "1", label: "Tests complete", tone: "success"}, {id: "2", label: "Building", tone: "working", progress: 42}]);
  const edits = signal<UI.Edit[]>([{id: "1", before: "Possibly fixes previews", after: "Fix preview length", note: "Use a direct verb" },
    {id: "2", before: "Tests passed", after: "All tests passed"}]);
  const memory = signal<UI.Memory[]>([
    {id: "rule", kind: "rule", label: "Always write a test", detail: "Project handbook", tag: "Used"},
    {id: "learning", kind: "context", label: "Reading release notes", learning: true},
  ]);
  let nextId = 0;
  const access = signal<Record<string, string>>({project: "ask"});
  const available: UI.Option[] = [
    {id: "project", label: "Project", icon: "git-branch"}, {id: "calendar", label: "Calendar", icon: "calendar-days"},
  ];
  const report = signal("");
  const source = signal<"failed" | "indexing" | "ready" | "removed">("failed");
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const jobs = signal<UI.Job[]>([{id: "test", label: "Weekly checks", schedule: "Monday", enabled: true,
    next: "09:00", result: {state: "completed", label: "Passed yesterday"}}]);
  function updateJob(id: string, patch: Partial<UI.Job>) {
    jobs.set(jobs().map(j => j.id === id ? {...j, ...patch} : j));
  }
  const files = signal("");
  const command: UI.PaletteCommand = { id: "diff", label: "Open patch", icon: "file-diff", group: "Project",
    shortcut: "Ctrl D", keywords: ["changes"], run: () => notify("Patch requested") };
  const run = signal(false);
  return (
    <View class="gap-4">
      <Row title="Local tool demo" detail={message()} />
      <Sample title="DecisionPrompt">
        <UI.DecisionPrompt questions={[{id: "target", label: "Which target?", choices: [{id: "Web", label: "Web"}, {id: "Desktop", label: "Desktop"}]},
          {id: "channel", label: "Choose a channel", choices: [{id: "stable", label: "Stable"}, {id: "beta", label: "Beta"}], skipLabel: "Agent decides"}]}
          backLabel="Back" doneLabel="Ready to build"
          submit="Continue" onSubmit={answers => notify("Target " + answers.target + (answers.channel ? " · " + answers.channel : ""))} />
      </Sample>
      <Sample title="InlineTextDiff">
        <UI.InlineTextDiff edits={[edits()[0]!, "Verification", edits()[1]!]}
          bulk={{accept: "Keep remaining", reject: "Discard remaining", done: "Review complete"}} acceptLabel="Keep" rejectLabel="Discard"
          onDecision={(id, decision) => edits.set(edits().map(e => e.id === id ? { ...e, decision } : e))} />
      </Sample>
      <Sample title="ToastStack">
        <UI.ToastStack notices={notices()} expandOnHover={filter() === "ToastStack"}
          expandLabel="Updates" dismissLabel="Dismiss" onDismiss={id => notices.set(notices().filter(n => n.id !== id))} />
      </Sample>
      <Sample title="ActionCards">
        <UI.ActionCards cards={[{id: "1", label: "Preview update", detail: "One change", action: command,
          preview: <UI.FileChange path="preview.ts" added={1} removed={1} />}]} />
      </Sample>
      <Sample title="ToolRail"><UI.ToolRail tools={tools} selected={current()} onSelect={id => current.set(id)} /></Sample>
      <Sample title="ZoomBar">
        <UI.ZoomBar zoom={zoom()} labels={{zoomIn: "In", zoomOut: "Out", fit: "Reset"}}
          onZoom={k => zoom.set(zoom() * k)} onFit={() => zoom.set(1)} />
      </Sample>
      <Sample title="RunDrawer">
        <UI.RunDrawer title="Run 128" labels={{ steps: "Steps", log: "Log", data: "Data" }}
          log={run() ? "Testing" : "Run finished"} data='{"tests":32}'
          status={run() ? {state: "working", label: "Testing"} : {state: "completed", label: "Finished"}}
          onStep={step => notify("Step " + step.title)}
          actions={[{id: "replay", label: run() ? "End run" : "Replay", icon: run() ? "square" : "rotate-ccw", run: () => run.set(!run())}]}
          steps={[{id: "test", title: "Unit tests", detail: "32 assertions",
            status: run() ? {state: "working", label: "Testing"} : {state: "completed", label: "Done"}}]} />
      </Sample>
      <Sample title="CommandPalette">
        <UI.CommandPalette placeholder="Filter commands" commands={[command,
          {id: "copy", label: "Copy project link", group: "Project", icon: "copy", disabled: true, run: () => {}},
          {id: "settings", label: "Preferences", group: "Settings", icon: "settings", run: () => notify("Settings requested")},
        ]} ask={{label: "Ask Ada", run: q => notify("Asked " + q)}} />
      </Sample>
      <Sample title="TeamMemory">
        <UI.TeamMemory items={memory()} edit="Edit" save="Save" remove="Forget"
          kinds={{all: "All", options: [{id: "rule", label: "Rules"}, {id: "context", label: "Context"}]}}
          create={{label: "Add memory", onAdd: label => memory.set([...memory(), {id: String(++nextId), kind: "rule", label, tag: "New"}])}}
          onSave={(id, label) => memory.set(memory().map(m => m.id === id ? {...m, label} : m))}
          onRemove={id => memory.set(memory().filter(m => m.id !== id))} />
      </Sample>
      <Sample title="ToolConnections">
        <UI.ToolConnections tools={available.filter(t => t.id in access()).map(t => ({
          ...t, level: access()[t.id]!, status: access()[t.id] === "off"
            ? {state: "idle", label: "Disconnected"} : {state: "completed", label: "Connected"},
          choices: [{id: "off", label: "Off"}, {id: "ask", label: "Ask"},
            {id: "allow", label: "Allow", confirmation: "Allow automatic access to " + t.label + "?"}],
        }))}
          connect={{label: "Connect tool", available, onConnect: id => {access.set({...access(), [id]: "ask"}); report.set("");}}}
          onRequest={(id, value) => { access.set({...access(), [id]: value}); report.set("Access · " + value); }}
          test={{id: "test", label: "Test connections", icon: "activity",
            run: () => report.set("Connected · " + Object.values(access()).filter(x => x !== "off").length)}} report={report()} />
      </Sample>
      <Sample title="KnowledgeSources">
        <UI.KnowledgeSources sources={source() === "removed" ? [] : [{id: "guide", label: "Developer guide", icon: "book-open",
          status: source() === "failed" ? {state: "failed", label: "Index failed"}
            : source() === "indexing" ? {state: "working", label: "Indexing"} : {state: "completed", label: "Synced"},
          progress: source() === "indexing" ? {done: 42, total: 84, unit: "pages"} : undefined,
          actions: [
            {id: "retry", label: source() === "failed" ? "Retry sync" : source() === "ready" ? "Resync" : "Finish sync",
              run: () => source.set(source() === "indexing" ? "ready" : "indexing")},
            {id: "remove", label: "Remove source", run: () => source.set("removed")},
          ],
        }]} add={source() === "removed" ? {id: "add", label: "Add guide", icon: "plus", run: () => source.set("indexing")} : undefined} />
      </Sample>
      <Sample title="RecurringJobs">
        <UI.RecurringJobs jobs={jobs().map(job => ({
          ...job, runNow: {id: "now", label: "Run now", run: () => updateJob(job.id, {result: {state: "working", label: "Running now"}})},
          actions: job.result?.state === "working"
            ? [{id: "finish", label: "Finish checks", run: () => updateJob(job.id, {result: {state: "completed", label: "Passed just now"}})}]
            : [{id: "delete", label: "Delete job", icon: "trash-2", run: () => jobs.set(jobs().filter(j => j.id !== job.id))}],
        }))} onToggle={(id, enabled) => updateJob(id, {enabled})} pausedLabel="Paused"
          create={{label: "New schedule", placeholder: "Task name", save: "Schedule", cancel: "Cancel",
            days: days.map(id => ({id, label: id})), presets: [{id: "all", label: "Every day", days}, {id: "week", label: "Weekdays", days: days.slice(0, 5)}],
            preview: selected => selected.join(", ") + " at 09:00",
            onCreate: (label, selected) => jobs.set([...jobs(), {id: String(++nextId), label, enabled: true, schedule: selected.join(", "), next: "09:00"}])}} />
      </Sample>
      <Sample title="FileExplorer">
        <UI.FileExplorer files={[{id: "folder", label: "src", children: [
          {id: "preview", label: "preview.ts", change: "M"}, {id: "index", label: "index.ts"},
          {id: "ui", label: "ui", children: [{id: "app", label: "App.tsx", change: "A"}]},
        ]}, {id: "readme", label: "README.md"}]}
          filter={{placeholder: "Filter files", changed: "Only changed", empty: "No files found", summary: n => n + " changed files"}}
          selected={files()} onOpen={id => { files.set(id); notify("File " + id); }} />
      </Sample>
    </View>
  );
}
