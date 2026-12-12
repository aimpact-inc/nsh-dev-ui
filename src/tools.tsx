import { Text, Input } from "./typography.tsx";
import { signal, View } from "nsh";
import { Button, Switch } from "nsh/base";
import type { IconName } from "./icons.tsx";
import { Actions, Chip, IconButton, Meter, Row, type Action, type Option } from "./parts.tsx";
import { StepTimeline, type Step } from "./activity.tsx";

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
      <Text testID={p.testID && p.testID + "-zoom"} class="w-12 text-center text-sm font-medium tabular-nums text-foreground">{Math.round(p.zoom * 100)}%</Text>
      <IconButton testID={p.testID && p.testID + "-in"} icon="plus" label={p.labels.zoomIn} onPress={() => p.onZoom(1.25)} />
      <View class="h-5 w-px bg-border" />
      <IconButton testID={p.testID && p.testID + "-fit"} icon="maximize" label={p.labels.fit} onPress={p.onFit} />
    </View>
  );
}

export function RunDrawer(p: {
  title: string; steps: readonly Step[]; log: string; data: string;
  labels: { steps: string; log: string; data: string }; defaultOpen?: boolean;
}) {
  const open = signal(p.defaultOpen ?? false);
  const tab = signal<"steps" | "log" | "data">("steps");
  return (
    <View class="gap-3 rounded-lg border border-border bg-card p-3">
      <Chip label={p.title} expanded={open()} onPress={() => open.set(!open())} />
      <If when={open()}>
        <View class="flex-row flex-wrap gap-2">
          <Each of={["steps", "log", "data"] as const} key={key => key}>
            {key => <Chip active={tab() === key()} label={p.labels[key()]} onPress={() => tab.set(key())} />}
          </Each>
        </View>
        <If when={tab() === "steps"} else={<Text class="font-mono text-xs text-foreground">{tab() === "log" ? p.log : p.data}</Text>}>
          <StepTimeline steps={p.steps} label={p.labels.steps} />
        </If>
      </If>
    </View>
  );
}

export function CommandPalette(p: {
  placeholder: string; commands: readonly Action[]; ask?: { label: string; run: (query: string) => void };
}) {
  const query = signal("");
  const results = () => p.commands.filter(c => c.label.toLowerCase().includes(query().trim().toLowerCase()));
  return (
    <View class="gap-2">
      <Input value={query()} placeholder={p.placeholder} accessibilityLabel={p.placeholder} class="h-11 rounded-lg bg-muted px-3 text-sm text-foreground"
        onChange={e => query.set(e.value)} onSubmit={() => results().find(c => !c.disabled)?.run()} />
      <Each of={results()} key={c => c.id}>
        {c => <Chip label={c().label} detail={c().detail} disabled={c().disabled} onPress={() => c().run()} />}
      </Each>
      <If when={p.ask && query().trim()}><Chip label={p.ask?.label ?? ""} onPress={() => p.ask?.run(query().trim())} /></If>
    </View>
  );
}

export function TeamMemory(p: {
  items: readonly Option[]; edit: string; save: string; remove: string;
  onSave: (id: string, text: string) => void; onRemove: (id: string) => void;
}) {
  return (
    <View class="gap-3">
      <Each of={p.items} key={m => m.id}>
        {m => {
          const draft = signal<string | undefined>(undefined);
          return (
            <View class="gap-2">
              <If when={draft() !== undefined} else={<Row title={m().label} detail={m().detail} />}>
                <Input class="h-11 rounded-lg bg-muted px-3 text-foreground" value={draft()} onChange={e => draft.set(e.value)} />
              </If>
              <View class="flex-row gap-2">
                <Chip label={draft() === undefined ? p.edit : p.save} disabled={draft() !== undefined && !draft()?.trim()}
                  onPress={() => {
                    if (draft() === undefined) draft.set(m().label);
                    else { p.onSave(m().id, draft()!.trim()); draft.set(undefined); }
                  }} />
                <Chip label={p.remove} onPress={() => p.onRemove(m().id)} />
              </View>
            </View>
          );
        }}
      </Each>
    </View>
  );
}

export function ToolConnections(p: {
  tools: readonly (Option & { level: string; choices: readonly Option[] })[];
  onRequest: (tool: string, level: string) => void;
}) {
  return (
    <View class="gap-2">
      <Each of={p.tools} key={tool => tool.id}>
        {tool => <View class="gap-2">
          <Row title={tool().label} detail={tool().detail} />
          <View class="flex-row flex-wrap gap-2">
            <Each of={tool().choices} key={choice => choice.id}>
              {choice => <Chip label={choice().label} active={tool().level === choice().id}
                disabled={tool().disabled || choice().disabled} onPress={() => p.onRequest(tool().id, choice().id)} />}
            </Each>
          </View>
        </View>}
      </Each>
    </View>
  );
}

export function KnowledgeSources(p: { sources: readonly (Option & { percent: number; actions?: readonly Action[] })[] }) {
  return (
    <View class="gap-3">
      <Each of={p.sources} key={s => s.id}>
        {s => <View class="gap-2">
          <Row title={s().label} detail={s().detail}><Actions actions={s().actions ?? []} /></Row>
          <Meter label={s().label} value={s().percent} />
        </View>}
      </Each>
    </View>
  );
}

export function RecurringJobs(p: {
  jobs: readonly (Option & { enabled: boolean; schedule: string })[]; onToggle: (id: string, enabled: boolean) => void;
}) {
  return (
    <View class="gap-2">
      <Each of={p.jobs} key={j => j.id}>
        {j => <Row title={j().label} detail={[j().schedule, j().detail].filter(Boolean).join(" · ")}>
          <Switch accessibilityLabel={j().label} checked={j().enabled} disabled={j().disabled}
            trackClass={j().enabled ? "h-6 w-11 rounded-full bg-primary p-1" : "h-6 w-11 rounded-full bg-muted-foreground p-1"}
            thumbClass="size-4 rounded-full bg-white" onChange={e => p.onToggle(j().id, e.checked)} />
        </Row>}
      </Each>
    </View>
  );
}

export interface ProjectFile extends Option {
  change?: "A" | "M" | "D";
  children?: readonly ProjectFile[];
}
export function FileExplorer(p: { files: readonly ProjectFile[]; selected?: string; onOpen: (id: string) => void }) {
  return (
    <View class="gap-1">
      <Each of={p.files} key={f => f.id}>
        {f => {
          const open = signal(false);
          return (
            <View>
              <Button class="min-h-10 justify-center rounded-lg px-2 hover:bg-muted selected:bg-muted"
                selected={p.selected === f().id} disabled={f().disabled} expanded={f().children ? open() : null}
                onPress={() => f().children ? open.set(!open()) : p.onOpen(f().id)}>
                <Row icon={f().children ? open() ? "folder-open" : "folder" : "file-code"} title={f().label} detail={f().detail}>
                  <Text class="font-mono text-xs text-primary">{f().change ?? ""}</Text>
                </Row>
              </Button>
              <If when={open() && f().children}>
                <View class="ml-3 border-l border-border pl-3">
                  <FileExplorer files={f().children ?? []} selected={p.selected} onOpen={p.onOpen} />
                </View>
              </If>
            </View>
          );
        }}
      </Each>
    </View>
  );
}
