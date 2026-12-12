import { signal, View } from "nsh";
import { DevText as Text } from "dev-ui";
import * as E from "dev-ui/extended";
import { Sample } from "../Sample.tsx";

export function ControlsSamples() {
  const draft = signal(true);
  const saved = signal(false);
  const paused = signal(false);
  const effort = signal(40);
  const interval = signal<[number, number]>([20, 80]);
  const agents = signal<number | null>(3);
  const index = signal(0);
  const choices = signal<Record<string, string>>({});
  const selected = signal<string[]>(["tests"]);
  const code = signal("");
  const finished = signal(false);
  return (
    <View class="gap-4">
      <Sample title="Badge">
        <View class="flex-row flex-wrap items-center gap-2">
          <E.Badge label="Ready" tone="success" icon="circle-check" />
          <E.Badge label="Review requested" dot tone="warning" />
          <If when={draft()}><E.Badge label="Draft" remove={{label: "Remove draft", run: () => draft.set(false)}} /></If>
        </View>
      </Sample>
      <Sample title="Buttons">
        <E.Buttons actions={[
          { id: "save", label: "Save draft", variant: "primary", icon: "file-check", done: saved() ? "Saved" : undefined,
            run: () => { saved.set(true); draft.set(true); } },
          { id: "reset", label: "Reset", icon: "rotate-ccw", variant: "line", run: () => saved.set(false) },
          { id: "cancel", label: "Discard", icon: "trash-2", variant: "ghost", disabled: !draft(),
            run: () => { saved.set(false); draft.set(false); } },
        ]} />
      </Sample>
      <Sample title="Progress">
        <E.Progress title="Index repository" state={paused() ? "paused" : "running"}
          steps={[{label: "Fetch files", total: 120}, {label: "Index sources", total: 60, unit: "files"}]}
          step={1} value={30} message={paused() ? "Index paused" : undefined}
          action={{id: "pause", label: paused() ? "Resume" : "Pause", icon: paused() ? "play" : "pause", run: () => paused.set(!paused())}} />
      </Sample>
      <Sample title="Slider">
        <E.Slider label="Effort" value={effort()} min={0} max={100} step={5} format={v => v + "%"}
          onChange={v => { if (typeof v === "number") effort.set(v); }}
          stops={[{label: "Quick", value: 20}, {label: "Balanced", value: 50}, {label: "Thorough", value: 90}]} />
        <E.Slider label="Time window" min={0} max={100} value={interval()} rangeLabels={["From", "To"]}
          format={v => v + "m"} onChange={v => { if (Array.isArray(v)) interval.set(v); }} />
      </Sample>
      <Sample title="NumberField">
        <E.NumberField label="Concurrent agents" min={1} max={8} value={agents()} onChange={agents.set} hint="Up to eight" />
      </Sample>
      <Sample title="Stepper">
        <E.Stepper labels={{ back: "Back", next: "Next", finish: "Finish" }} index={index()} values={choices()}
          steps={[
            { id: "scope", label: "Review scope", detail: "Which files should be included?", options: [
              { id: "patch", label: "Changed files" }, { id: "all", label: "All sources" },
            ] },
            { id: "send", label: "Confirm", detail: finished() ? "Review scheduled locally" :
              (choices().scope === "patch" ? "Review this patch only" : "Review the project") },
          ]} onChoose={(id, value) => { finished.set(false); choices.set({...choices(), [id]: value}); }}
          onStep={index.set} onFinish={() => finished.set(true)} />
      </Sample>
      <Sample title="MultiSelect">
        <E.MultiSelect label="Checks" placeholder="Filter checks" empty="No matching checks" limit={2}
          options={[{id: "tests", label: "Tests"}, {id: "build", label: "Build"}, {id: "docs", label: "Docs"}]}
          value={selected()} onChange={selected.set} clearLabel="Clear checks" />
        <Text class="text-sm text-muted-foreground">{selected().length} selected</Text>
      </Sample>
      <Sample title="OtpField">
        <E.OtpField label="Sample digits" value={code()} onChange={code.set}
          message={code().length === 6 ? "Six digits entered" : "Use dummy digits. This demo is local."} />
      </Sample>
    </View>
  );
}
