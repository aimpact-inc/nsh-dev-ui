import { signal, View } from "nsh";
import { DevText as Text } from "dev-ui";
import * as E from "dev-ui/extended";
import { Sample } from "../Sample.tsx";
import { lang, t } from "../language.ts";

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
          <E.Badge label={t("Ready")} tone="success" icon="circle-check" />
          <E.Badge label={t("Review requested")} dot tone="warning" />
          <If when={draft()}><E.Badge label={t("Draft")} remove={{label: t("Remove draft"), run: () => draft.set(false)}} /></If>
        </View>
      </Sample>
      <Sample title="Buttons">
        <E.Buttons actions={[
          { id: "save", label: t("Save draft"), variant: "primary", icon: "file-check", done: saved() ? t("Saved") : undefined,
            run: () => { saved.set(true); draft.set(true); } },
          { id: "reset", label: t("Reset"), icon: "rotate-ccw", variant: "line", run: () => saved.set(false) },
          { id: "cancel", label: t("Discard"), icon: "trash-2", variant: "ghost", disabled: !draft(),
            run: () => { saved.set(false); draft.set(false); } },
        ]} />
      </Sample>
      <Sample title="Progress">
        <E.Progress title={t("Index repository")} state={paused() ? "paused" : "running"}
          steps={[{label: t("Fetch files"), total: 120}, {label: t("Index sources"), total: 60, unit: t("files")}]}
          step={1} value={30} message={paused() ? t("Index paused") : undefined}
          action={{id: "pause", label: paused() ? t("Resume") : t("Pause"), icon: paused() ? "play" : "pause", run: () => paused.set(!paused())}} />
      </Sample>
      <Sample title="Slider">
        <E.Slider label={t("Effort")} value={effort()} min={0} max={100} step={5} format={v => v + "%"}
          onChange={v => { if (typeof v === "number") effort.set(v); }}
          stops={[{label: t("Quick"), value: 20}, {label: t("Balanced"), value: 50}, {label: t("Thorough"), value: 90}]} />
        <E.Slider label={t("Time window")} min={0} max={100} value={interval()} rangeLabels={[t("From"), t("To")]}
          format={v => v + "m"} onChange={v => { if (Array.isArray(v)) interval.set(v); }} />
      </Sample>
      <Sample title="NumberField">
        <E.NumberField label={t("Concurrent agents")} min={1} max={8} value={agents()} onChange={agents.set} hint={t("Up to eight")} />
      </Sample>
      <Sample title="Stepper">
        <E.Stepper labels={{ back: t("Back"), next: t("Next"), finish: t("Finish") }} index={index()} values={choices()}
          steps={[
            { id: "scope", label: t("Review scope"), detail: t("Which files should be included?"), options: [
              { id: "patch", label: t("Changed files") }, { id: "all", label: t("All sources") },
            ] },
            { id: "send", label: t("Confirm"), detail: finished() ? t("Review scheduled locally") :
              (choices().scope === "patch" ? t("Review this patch only") : t("Review the project")) },
          ]} onChoose={(id, value) => { finished.set(false); choices.set({...choices(), [id]: value}); }}
          onStep={index.set} onFinish={() => finished.set(true)} />
      </Sample>
      <Sample title="MultiSelect">
        <E.MultiSelect label={t("Checks")} placeholder={t("Filter checks")} empty={t("No matching checks")} limit={2}
          options={[{id: "tests", label: t("Tests")}, {id: "build", label: t("Build")}, {id: "docs", label: t("Docs")}]}
          value={selected()} onChange={selected.set} clearLabel={t("Clear checks")} />
        <Text class="text-sm text-muted-foreground">{lang === "zh" ? "已选 " + selected().length + " 项" : selected().length + " selected"}</Text>
      </Sample>
      <Sample title="OtpField">
        <E.OtpField label={t("Sample digits")} value={code()} onChange={code.set}
          message={code().length === 6 ? t("Six digits entered") : t("Use dummy digits. This demo is local.")} />
      </Sample>
    </View>
  );
}
