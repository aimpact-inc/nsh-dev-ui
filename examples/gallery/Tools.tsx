import { signal, View } from "nsh";
import * as UI from "dev-ui";
import { Row } from "../../src/parts.tsx";
import { Sample, SampleFilter } from "./Sample.tsx";
import { lang, t } from "./language.ts";

export function Tools() {
  const filter = SampleFilter();
  const message = signal(t("No action yet"));
  const notify = (value: string) => message.set(value);
  const tools = [{ id: "select", label: t("Select"), icon: "mouse-pointer-2" }, { id: "note", label: t("Sticky note"), icon: "sticky-note" }] as const;
  const current = signal("select");
  const zoom = signal(1);
  const notices = signal<UI.Notice[]>([{id: "1", label: t("Tests complete"), tone: "success"}, {id: "2", label: t("Building"), tone: "working", progress: 42}]);
  const edits = signal<UI.Edit[]>([{id: "1", before: t("Possibly fixes previews"), after: t("Fix preview length"), note: t("Use a direct verb") },
    {id: "2", before: t("Tests passed"), after: t("All tests passed")}]);
  const memory = signal<UI.Memory[]>([
    {id: "rule", kind: "rule", label: t("Always write a test"), detail: t("Project handbook"), tag: t("Used")},
    {id: "learning", kind: "context", label: t("Reading release notes"), learning: true},
  ]);
  let nextId = 0;
  const access = signal<Record<string, string>>({project: "ask"});
  const available: UI.Option[] = [
    {id: "project", label: t("Project"), icon: "git-branch"}, {id: "calendar", label: t("Calendar"), icon: "calendar-days"},
  ];
  const report = signal("");
  const source = signal<"failed" | "indexing" | "ready" | "removed">("failed");
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
  const jobs = signal<UI.Job[]>([{id: "test", label: t("Weekly checks"), schedule: t("Monday"), enabled: true,
    next: "09:00", result: {state: "completed", label: t("Passed yesterday")}}]);
  function updateJob(id: string, patch: Partial<UI.Job>) {
    jobs.set(jobs().map(j => j.id === id ? {...j, ...patch} : j));
  }
  const files = signal("");
  const command: UI.PaletteCommand = { id: "diff", label: t("Open patch"), icon: "file-diff", group: t("Project"),
    shortcut: "Ctrl D", keywords: [t("changes")], run: () => notify(t("Patch requested")) };
  const run = signal(false);
  return (
    <View class="gap-4">
      <Row title={t("Local tool demo")} detail={message()} />
      <Sample title="DecisionPrompt">
        <UI.DecisionPrompt questions={[{id: "target", label: t("Which target?"), choices: [{id: "Web", label: t("Web")}, {id: "Desktop", label: t("Desktop")}]},
          {id: "channel", label: t("Choose a channel"), choices: [{id: "stable", label: t("Stable")}, {id: "beta", label: t("Beta")}], skipLabel: t("Agent decides")}]}
          backLabel={t("Back")} doneLabel={t("Ready to build")}
          submit={t("Continue")} onSubmit={answers => notify(lang === "zh"
            ? "目标平台：" + (answers.target === "Desktop" ? "桌面端" : answers.target)
              + (answers.channel ? " · " + (answers.channel === "stable" ? t("Stable") : t("Beta")) : "")
            : "Target " + answers.target + (answers.channel ? " · " + answers.channel : ""))} />
      </Sample>
      <Sample title="InlineTextDiff">
        <UI.InlineTextDiff edits={[edits()[0]!, t("Verification"), edits()[1]!]}
          bulk={{accept: t("Keep remaining"), reject: t("Discard remaining"), done: t("Review complete")}} acceptLabel={t("Keep")} rejectLabel={t("Discard")}
          onDecision={(id, decision) => edits.set(edits().map(e => e.id === id ? { ...e, decision } : e))} />
      </Sample>
      <Sample title="ToastStack">
        <UI.ToastStack notices={notices()} expandOnHover={filter() === "ToastStack"}
          expandLabel={t("Updates")} dismissLabel={t("Dismiss")} onDismiss={id => notices.set(notices().filter(n => n.id !== id))} />
      </Sample>
      <Sample title="ActionCards">
        <UI.ActionCards cards={[{id: "1", label: t("Preview update"), detail: t("One change"), action: command,
          preview: <UI.FileChange path="preview.ts" added={1} removed={1} />}]} />
      </Sample>
      <Sample title="ToolRail"><UI.ToolRail tools={tools} selected={current()} onSelect={id => current.set(id)} /></Sample>
      <Sample title="ZoomBar">
        <UI.ZoomBar zoom={zoom()} labels={{zoomIn: t("In"), zoomOut: t("Out"), fit: t("Reset")}}
          onZoom={k => zoom.set(zoom() * k)} onFit={() => zoom.set(1)} />
      </Sample>
      <Sample title="RunDrawer">
        <UI.RunDrawer title={t("Run 128")} labels={{ steps: t("Steps"), log: t("Log"), data: t("Data") }}
          log={run() ? t("Testing") : t("Run finished")} data='{"tests":32}'
          status={run() ? {state: "working", label: t("Testing")} : {state: "completed", label: t("Finished")}}
          onStep={step => notify((lang === "zh" ? "步骤 " : "Step ") + step.title)}
          actions={[{id: "replay", label: run() ? t("End run") : t("Replay"), icon: run() ? "square" : "rotate-ccw", run: () => run.set(!run())}]}
          steps={[{id: "test", title: t("Unit tests"), detail: t("32 assertions"),
            status: run() ? {state: "working", label: t("Testing")} : {state: "completed", label: t("Done")}}]} />
      </Sample>
      <Sample title="CommandPalette">
        <UI.CommandPalette placeholder={t("Filter commands")} commands={[command,
          {id: "copy", label: t("Copy project link"), group: t("Project"), icon: "copy", disabled: true, run: () => {}},
          {id: "settings", label: t("Preferences"), group: t("Settings"), icon: "settings", run: () => notify(t("Settings requested"))},
        ]} ask={{label: t("Ask Ada"), run: q => notify((lang === "zh" ? "已提问 " : "Asked ") + q)}} />
      </Sample>
      <Sample title="TeamMemory">
        <UI.TeamMemory items={memory()} edit={t("Edit")} save={t("Save")} remove={t("Forget")} cancel={t("Cancel")}
          kinds={{all: t("All"), options: [{id: "rule", label: t("Rules")}, {id: "context", label: t("Context")}]}}
          create={{label: t("Add memory"), onAdd: label => memory.set([...memory(), {id: String(++nextId), kind: "rule", label, tag: t("New")}])}}
          onSave={(id, label) => memory.set(memory().map(m => m.id === id ? {...m, label} : m))}
          onRemove={id => memory.set(memory().filter(m => m.id !== id))} />
      </Sample>
      <Sample title="ToolConnections">
        <UI.ToolConnections tools={available.filter(tool => tool.id in access()).map(tool => ({
          ...tool, level: access()[tool.id]!, status: access()[tool.id] === "off"
            ? {state: "idle", label: t("Disconnected")} : {state: "completed", label: t("Connected")},
          choices: [{id: "off", label: t("Off")}, {id: "ask", label: t("Ask")},
            {id: "allow", label: t("Allow"), confirmation: lang === "zh" ? "允许自动访问" + tool.label + "吗？" : "Allow automatic access to " + tool.label + "?"}],
        }))}
          confirm={t("Confirm")} cancel={t("Cancel")}
          connect={{label: t("Connect tool"), available, onConnect: id => {access.set({...access(), [id]: "ask"}); report.set("");}}}
          onRequest={(id, value) => { access.set({...access(), [id]: value}); report.set(lang === "zh"
            ? "访问权限 · " + (value === "off" ? t("Off") : value === "ask" ? t("Ask") : t("Allow")) : "Access · " + value); }}
          test={{id: "test", label: t("Test connections"), icon: "activity",
            run: () => report.set((lang === "zh" ? "已连接 · " : "Connected · ") + Object.values(access()).filter(x => x !== "off").length)}} report={report()} />
      </Sample>
      <Sample title="KnowledgeSources">
        <UI.KnowledgeSources sources={source() === "removed" ? [] : [{id: "guide", label: t("Developer guide"), icon: "book-open",
          status: source() === "failed" ? {state: "failed", label: t("Index failed")}
            : source() === "indexing" ? {state: "working", label: t("Indexing")} : {state: "completed", label: t("Synced")},
          progress: source() === "indexing" ? {done: 42, total: 84, unit: t("pages")} : undefined,
          actions: [
            {id: "retry", label: source() === "failed" ? t("Retry sync") : source() === "ready" ? t("Resync") : t("Finish sync"),
              run: () => source.set(source() === "indexing" ? "ready" : "indexing")},
            {id: "remove", label: t("Remove source"), run: () => source.set("removed")},
          ],
        }]} add={source() === "removed" ? {id: "add", label: t("Add guide"), icon: "plus", run: () => source.set("indexing")} : undefined} />
      </Sample>
      <Sample title="RecurringJobs">
        <UI.RecurringJobs jobs={jobs().map(job => ({
          ...job, runNow: {id: "now", label: t("Run now"), run: () => updateJob(job.id, {result: {state: "working", label: t("Running now")}})},
          actions: job.result?.state === "working"
            ? [{id: "finish", label: t("Finish checks"), run: () => updateJob(job.id, {result: {state: "completed", label: t("Passed just now")}})}]
            : [{id: "delete", label: t("Delete job"), icon: "trash-2", run: () => jobs.set(jobs().filter(j => j.id !== job.id))}],
        }))} onToggle={(id, enabled) => updateJob(id, {enabled})} pausedLabel={t("Paused")}
          create={{label: t("New schedule"), placeholder: t("Task name"), save: t("Schedule"), cancel: t("Cancel"),
            days: days.map(id => ({id, label: t(id)})), presets: [{id: "all", label: t("Every day"), days}, {id: "week", label: t("Weekdays"), days: days.slice(0, 5)}],
            preview: selected => lang === "zh" ? (selected as typeof days[number][]).map(t).join("、") + " 09:00" : selected.join(", ") + " at 09:00",
            onCreate: (label, selected) => jobs.set([...jobs(), {id: String(++nextId), label, enabled: true, schedule: (selected as typeof days[number][]).map(id => t(id)).join(lang === "zh" ? "、" : ", "), next: "09:00"}])}} />
      </Sample>
      <Sample title="FileExplorer">
        <UI.FileExplorer files={[{id: "folder", label: "src", children: [
          {id: "preview", label: "preview.ts", change: "M"}, {id: "index", label: "index.ts"},
          {id: "ui", label: "ui", children: [{id: "app", label: "App.tsx", change: "A"}]},
        ]}, {id: "readme", label: "README.md"}]}
          filter={{placeholder: t("Filter files"), changed: t("Only changed"), empty: t("No files found"), summary: n => lang === "zh" ? n + " 个文件有改动" : n + " changed files"}}
          selected={files()} onOpen={id => { files.set(id); notify((lang === "zh" ? "文件 " : "File ") + id); }} />
      </Sample>
    </View>
  );
}
