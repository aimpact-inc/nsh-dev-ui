import { signal, Text, View, type JSX } from "nsh";
import { Button, Input, Switch, Tooltip as Hint } from "nsh/base";
import { Actions, Chip, Meter, Row, type Action, type Option } from "./parts.tsx";
import { StepTimeline, type Step } from "./activity.tsx";

export function DecisionPrompt(p: {
  questions: readonly { id: string; label: string; choices: readonly Option[] }[];
  submit: string; onSubmit: (answers: Readonly<Record<string, string>>) => void;
}) {
  const answers = signal<Record<string, string>>({});
  const ready = () => p.questions.length > 0 && p.questions.every(q =>
    q.choices.some(c => !c.disabled && answers()[q.id] === c.id));
  return (
    <View class="gap-3">
      <Each of={p.questions} key={q => q.id}>
        {q => <View class="gap-2">
          <Text class="text-sm text-foreground">{q().label}</Text>
          <View class="flex-row flex-wrap gap-2">
            <Each of={q().choices} key={c => c.id}>
              {c => <Chip label={c().label} detail={c().detail} disabled={c().disabled} active={answers()[q().id] === c().id}
                onPress={() => answers.set({ ...answers(), [q().id]: c().id })} />}
            </Each>
          </View>
        </View>}
      </Each>
      <Chip label={p.submit} disabled={!ready()} onPress={() => {
        if (ready()) p.onSubmit(Object.fromEntries(p.questions.map(q => [q.id, answers()[q.id]!])));
      }} />
    </View>
  );
}

export function ActionCards(p: { cards: readonly (Option & { preview?: JSX.Element; action: Action })[] }) {
  return (
    <View class="flex-row flex-wrap gap-3">
      <Each of={p.cards} key={c => c.id}>
        {c => <View class="min-w-44 flex-1 gap-2 rounded-lg border border-border p-3">
          {c().preview}
          <Row title={c().label} detail={c().detail} />
          <Actions actions={[c().action]} />
        </View>}
      </Each>
    </View>
  );
}

export interface Edit {
  id: string;
  before: string;
  after: string;
  decision?: "accept" | "reject";
}
export function InlineTextDiff(p: {
  edits: readonly Edit[]; acceptLabel: string; rejectLabel: string;
  onDecision: (id: string, choice: "accept" | "reject") => void;
}) {
  return (
    <View class="gap-3">
      <Each of={p.edits} key={e => e.id}>
        {e => <View class="gap-1">
          <If when={e().decision !== "accept" && e().before}>
            <Text class={e().decision ? "text-sm text-foreground" : "text-sm text-destructive line-through"}>{e().before}</Text>
          </If>
          <If when={e().decision !== "reject" && e().after}>
            <Text class={e().decision ? "text-sm text-foreground" : "text-sm text-success"}>{e().after}</Text>
          </If>
          <If when={!e().decision}>
            <View class="flex-row gap-2">
              <Chip label={p.rejectLabel} onPress={() => p.onDecision(e().id, "reject")} />
              <Chip label={p.acceptLabel} onPress={() => p.onDecision(e().id, "accept")} />
            </View>
          </If>
        </View>}
      </Each>
    </View>
  );
}

export interface Notice extends Option {
  action?: Action;
  progress?: number;
  tone?: "normal" | "error" | "success";
}
export function Toast(p: { notice: Notice; dismissLabel: string; onDismiss: (id: string) => void }) {
  return (
    <View accessibilityLiveRegion="polite" class="gap-2 rounded-lg border border-border bg-card p-3 shadow-sm">
      <Row title={(p.notice.tone === "error" ? "! " : p.notice.tone === "success" ? "✓ " : "") + p.notice.label}
        detail={p.notice.detail}>
        <If when={p.notice.action}>{a => <Actions actions={[a()]} />}</If>
        <Chip label={p.dismissLabel} onPress={() => p.onDismiss(p.notice.id)} />
      </Row>
      <If when={p.notice.progress !== undefined}><Meter value={p.notice.progress!} label={p.notice.label} /></If>
    </View>
  );
}
export function ToastStack(p: { notices: readonly Notice[]; expandLabel: string; dismissLabel: string; onDismiss: (id: string) => void }) {
  const expanded = signal(false);
  const hover = signal(false);
  return (
    <View class="gap-2" onMouseEnter={() => hover.set(true)} onMouseLeave={() => hover.set(false)}>
      <Each of={expanded() || hover() ? p.notices : p.notices.slice(0, 1)} key={n => n.id}>
        {n => <Toast notice={n()} dismissLabel={p.dismissLabel} onDismiss={p.onDismiss} />}
      </Each>
      <If when={p.notices.length > 1}>
        <Chip label={p.expandLabel + " · " + p.notices.length} expanded={expanded()} onPress={() => expanded.set(!expanded())} />
      </If>
    </View>
  );
}

export function ToolRail(p: { tools: readonly (Option & { icon: string; shortcut?: string })[]; selected: string; onSelect: (id: string) => void }) {
  return (
    <View class="self-start gap-1 rounded-xl border border-border bg-card p-1 shadow-sm">
      <Each of={p.tools} key={t => t.id}>
        {t => <View tooltip={<Hint class="rounded-lg bg-foreground px-2 py-1"><Text class="text-xs text-background">{t().label} {t().shortcut}</Text></Hint>}>
          <Button accessibilityLabel={t().label} disabled={t().disabled} selected={p.selected === t().id}
            class="size-11 items-center justify-center rounded-lg hover:bg-muted selected:bg-primary" onPress={() => p.onSelect(t().id)}>
            <Text class={p.selected === t().id ? "text-lg text-primary-foreground" : "text-lg text-foreground"}>{t().icon}</Text>
          </Button>
        </View>}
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
      <Button testID={p.testID && p.testID + "-out"} accessibilityLabel={p.labels.zoomOut}
        class="size-11 items-center justify-center" onPress={() => p.onZoom(0.8)}>
        <Text class="text-lg text-foreground">−</Text>
      </Button>
      <Text testID={p.testID && p.testID + "-zoom"} class="w-12 text-center text-xs tabular-nums text-foreground">{Math.round(p.zoom * 100)}%</Text>
      <Button testID={p.testID && p.testID + "-in"} accessibilityLabel={p.labels.zoomIn}
        class="size-11 items-center justify-center" onPress={() => p.onZoom(1.25)}>
        <Text class="text-lg text-foreground">+</Text>
      </Button>
      <Button testID={p.testID && p.testID + "-fit"} class="h-11 justify-center border-l border-border px-3" onPress={p.onFit}>
        <Text class="text-xs font-semibold text-foreground">{p.labels.fit}</Text>
      </Button>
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
                <Row title={(f().children ? open() ? "⌄ " : "› " : "") + f().label} detail={f().detail}>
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
