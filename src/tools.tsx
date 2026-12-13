import { Text } from "nsh-design/typography";
import { signal, View } from "nsh";
import type { IconName } from "nsh-design/icons";
import { Actions, Chip, IconButton, type Action, type Option } from "./parts.tsx";
import { StatusPill, StepTimeline, type Step, type Status } from "./activity.tsx";

export function ToolRail(p: {
  tools: readonly (Option & { icon: IconName; shortcut?: string })[];
  selected: string;
  onSelect: (id: string) => void;
  horizontal?: boolean;
}) {
  return (
    <View role="toolbar" class={(p.horizontal ? "flex-row " : "") + "self-start gap-1 rounded-xl border border-border bg-card p-1 shadow-sm"}>
      <Each of={p.tools} key={t => t.id}>
        {t => <IconButton icon={t().icon} size={20} label={t().label} shortcut={t().shortcut}
          disabled={t().disabled} active={p.selected === t().id} onPress={() => p.onSelect(t().id)} />}
      </Each>
    </View>
  );
}

export interface ZoomControls {
  zoom: number; labels: { zoomIn: string; zoomOut: string; fit: string };
  onZoom: (factor: number) => void; onFit: () => void; history?: readonly Action[]; testID?: string;
}
export function ZoomBar(p: ZoomControls) {
  return (
    <View class="flex-row items-center rounded-xl border border-border bg-card shadow-sm">
      <If when={p.history?.length}><Actions actions={p.history ?? []} /></If>
      <IconButton testID={p.testID && p.testID + "-out"} icon="minus" label={p.labels.zoomOut} onPress={() => p.onZoom(0.8)} />
      <Text testID={p.testID && p.testID + "-zoom"} class="w-12 text-center text-sm font-medium tabular-nums text-foreground">{p.zoom < 0.01 ? "<1%" : Math.round(p.zoom * 100) + "%"}</Text>
      <IconButton testID={p.testID && p.testID + "-in"} icon="plus" label={p.labels.zoomIn} onPress={() => p.onZoom(1.25)} />
      <View class="h-5 w-px bg-border" />
      <IconButton testID={p.testID && p.testID + "-fit"} icon="maximize" label={p.labels.fit} onPress={p.onFit} />
    </View>
  );
}

export function RunDrawer(p: {
  title: string; steps: readonly Step[]; log: string; data: string;
  status?: Status;
  actions?: readonly Action[];
  onStep?: (step: Step) => void;
  labels: { steps: string; log: string; data: string }; defaultOpen?: boolean;
}) {
  const open = signal(p.defaultOpen ?? false);
  const tab = signal<"steps" | "log" | "data">("steps");
  return (
    <View class="gap-3 rounded-lg border border-border bg-card p-3">
      <View class="flex-row flex-wrap items-center gap-2">
        <Chip quiet icon={open() ? "chevron-down" : "chevron-right"} label={p.title} expanded={open()} onPress={() => open.set(!open())} />
        <If when={p.status}>{s => <StatusPill state={s().state} label={s().label} meta={s().meta} icon={s().icon} />}</If>
      </View>
      <If when={open()}>
        <View class="flex-row flex-wrap gap-2">
          <Each of={["steps", "log", "data"] as const} key={key => key}>
            {key => <Chip active={tab() === key()} label={p.labels[key()]} onPress={() => tab.set(key())} />}
          </Each>
        </View>
        <If when={tab() === "steps"} else={<Text class="rounded-lg bg-muted p-3 font-mono text-xs leading-5 text-foreground">{tab() === "log" ? p.log : p.data}</Text>}>
          <StepTimeline steps={p.steps} label={p.labels.steps} onStep={p.onStep} />
        </If>
        <If when={p.actions}>{actions => <Actions actions={actions()} />}</If>
      </If>
    </View>
  );
}
