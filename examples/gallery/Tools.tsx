import { signal, View } from "nsh";
import * as UI from "dev-ui";
import { Row } from "../../src/parts.tsx";
import { Sample } from "./Sample.tsx";

export function Tools() {
  const message = signal("No action yet");
  const notify = (value: string) => message.set(value);
  const tools = [{ id: "select", label: "Select", icon: "mouse-pointer-2" }, { id: "note", label: "Sticky note", icon: "sticky-note" }] as const;
  const current = signal("select");
  const zoom = signal(1);
  const notices = signal<UI.Notice[]>([{id: "1", label: "Tests complete", tone: "success"}, {id: "2", label: "Building", tone: "working", progress: 42}]);
  const edits = signal<UI.Edit[]>([{id: "1", before: "Possibly fixes previews", after: "Fix preview length", note: "Use a direct verb" },
    {id: "2", before: "Tests passed", after: "All tests passed"}]);
  const memory = signal([{ id: "m", label: "Always write a test" }]);
  const enabled = signal(true);
  const access = signal("read");
  const files = signal("");
  const command = { id: "diff", label: "Open patch", run: () => notify("Patch requested") };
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
        <UI.ToastStack notices={notices()} expandLabel="Updates" dismissLabel="Dismiss" onDismiss={id => notices.set(notices().filter(n => n.id !== id))} />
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
        <UI.RunDrawer title="Run 128" labels={{ steps: "Steps", log: "Log", data: "Data" }} log="Run finished" data='{"tests":32}'
          steps={[{ id: "done", title: "Test", status: {state: "completed", label: "Done"} }]} />
      </Sample>
      <Sample title="CommandPalette">
        <UI.CommandPalette placeholder="Filter commands" commands={[command]} ask={{label: "Ask Ada", run: notify}} />
      </Sample>
      <Sample title="TeamMemory">
        <UI.TeamMemory items={memory()} edit="Edit" save="Save" remove="Forget" onSave={(id, label) => memory.set([{ id, label }])}
          onRemove={() => memory.set([])} />
      </Sample>
      <Sample title="ToolConnections">
        <UI.ToolConnections tools={[{ id: "source", label: "Project", level: access(), choices: [{id: "off", label: "Off"}, {id: "read", label: "Read"}]}]}
          onRequest={(_, value) => access.set(value)} />
      </Sample>
      <Sample title="KnowledgeSources"><UI.KnowledgeSources sources={[{id: "guide", label: "Developer guide", percent: 50}]} /></Sample>
      <Sample title="RecurringJobs">
        <UI.RecurringJobs jobs={[{ id: "test", label: "Weekly checks", schedule: "Monday", enabled: enabled() }]} onToggle={(_, v) => enabled.set(v)} />
      </Sample>
      <Sample title="FileExplorer">
        <UI.FileExplorer files={[{ id: "folder", label: "src", children: [{id: "preview", label: "preview.ts", change: "M"}]}]}
          selected={files()} onOpen={id => { files.set(id); notify("File " + id); }} />
      </Sample>
    </View>
  );
}
