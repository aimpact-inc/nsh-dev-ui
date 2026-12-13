import { signal, View, type JSX } from "nsh";
import { Button } from "nsh/base";
import { Text, Input } from "nsh-design/typography";
import { Icon } from "nsh-design/icons";
import { Actions, Chip, IconButton, Row, Switch, type Action, type Option } from "../parts.tsx";
import { StatusPill, StepTimeline, ToolCall as Call, type Status, type Step } from "../activity.tsx";
import { Composer } from "../composer.tsx";
import { LiveAnswer } from "../content.tsx";
import { Badge, Buttons, type ButtonAction } from "./controls.tsx";
export * from "./sessions.tsx";

export interface CallRecord {
  id: string; name: string; server?: string; status: Status; duration?: string; input: string; output: string;
}
export function ToolCall(p: { message?: string; calls: readonly CallRecord[]; reply?: string }) {
  return (
    <View class="gap-2">
      <If when={p.message}><Text class="text-sm leading-5 text-foreground">{p.message}</Text></If>
      <Each of={p.calls} key={item => item.id}>{item =>
        <View class="gap-1">
          <If when={item().server || item().duration}>
            <Text class="text-xs text-muted-foreground">{[item().server, item().duration].filter(Boolean).join(" · ")}</Text>
          </If>
          <Call testID={"call-" + item().id} name={item().name} input={item().input}
            output={item().output} status={item().status} />
        </View>}
      </Each>
      <If when={p.reply}><Text class="text-sm leading-5 text-foreground">{p.reply}</Text></If>
    </View>
  );
}

export type ConversationBlock =
  | { id: string; kind: "user"; text: string }
  | { id: string; kind: "answer"; markdown: string; streaming?: boolean }
  | { id: string; kind: "status"; status: Status }
  | { id: string; kind: "group"; label: string; open?: boolean; children: JSX.Element }
  | { id: string; kind: "view"; children: JSX.Element };

function Block(p: { block: ConversationBlock }) {
  const expanded = signal<boolean | null>(null);
  const user = () => p.block.kind === "user" ? p.block : undefined;
  const answer = () => p.block.kind === "answer" ? p.block : undefined;
  const status = () => p.block.kind === "status" ? p.block.status : undefined;
  const group = () => p.block.kind === "group" ? p.block : undefined;
  const content = () => p.block.kind === "view" ? p.block : undefined;
  return (
    <View>
      <If when={user()}>{b => <View class="self-end rounded-xl bg-primary/10 px-4 py-3">
        <Text class="text-sm leading-5 text-foreground">{b().text}</Text>
      </View>}</If>
      <If when={answer()}>{b => <LiveAnswer markdown={b().markdown} streaming={!!b().streaming} />}</If>
      <If when={status()}>{s => <StatusPill {...s()} />}</If>
      <If when={content()}>{b => <View>{b().children}</View>}</If>
      <If when={group()}>{b => {
        const show = () => expanded() ?? !!b().open;
        return (
          <View class="gap-2">
            <Button expanded={show()} accessibilityLabel={b().label} onPress={() => expanded.set(!show())}
              class="min-h-10 flex-row items-center gap-2 rounded-lg px-2 hover:bg-muted focus-visible:ring-2">
              <Icon name={show() ? "chevron-down" : "chevron-right"} class="text-muted-foreground" />
              <Text class="text-sm font-medium text-foreground">{b().label}</Text>
            </Button>
            <If when={show()}><View class="border-l border-border pl-3">{b().children}</View></If>
          </View>
        );
      }}</If>
    </View>
  );
}

export interface ConversationTab extends Option {
  unread?: boolean; running?: boolean; status?: Status; blocks: readonly ConversationBlock[]; followUps?: readonly Option[];
}
export function AgentHarness(p: {
  tabs: readonly ConversationTab[]; value: string; onSelect: (id: string) => void;
  onSend: (id: string, text: string) => void; onStop: (id: string) => void;
  labels: { conversations: string; placeholder: string; send: string; stop: string; empty: string };
  panel?: {title: string; close: string; onClose: () => void; content: JSX.Element};
  workspace?: JSX.Element; composerTools?: readonly Action[];
}) {
  const drafts = signal<Record<string, string>>({});
  const current = () => p.tabs.find(t => t.id === p.value);
  function change(id: string, text: string) { drafts.set({...drafts(), [id]: text}); }
  return (
    <View class="gap-3">
      {p.workspace}
      <View role="tablist" accessibilityLabel={p.labels.conversations} class="flex-row flex-wrap gap-2">
        <Each of={p.tabs} key={t => t.id}>
          {t => <Button role="tab" selected={t().id === p.value} disabled={t().disabled}
            accessibilityLabel={t().label} onPress={() => p.onSelect(t().id)}
            class="min-h-10 flex-row items-center gap-2 rounded-lg px-3 hover:bg-muted selected:bg-primary/10 focus-visible:ring-2">
            <Icon name={t().unread ? "circle-dot" : "message-circle"} class={t().id === p.value ? "text-primary" : "text-muted-foreground"} />
            <Text class="text-sm font-medium text-foreground">{t().label}</Text>
          </Button>}
        </Each>
      </View>
      <If when={current()} else={<Text class="text-sm text-muted-foreground">{p.labels.empty}</Text>}>{tab =>
        <View class="gap-3">
          <If when={tab().status}>{s => <StatusPill {...s()} />}</If>
          <Each of={tab().blocks} key={b => tab().id + "/" + b.id}>
            {b => <Block block={b()} />}
          </Each>
          <If when={p.panel}>{panel =>
            <View class="gap-2 rounded-xl border border-border p-3">
              <Row title={panel().title}><IconButton label={panel().close} icon="x" onPress={() => panel().onClose()} /></Row>
              {panel().content}
            </View>}
          </If>
          <View class="flex-row flex-wrap gap-2">
            <Each of={tab().followUps ?? []} key={o => o.id}>{o =>
              <Chip label={o().label} icon={o().icon} disabled={tab().running || o().disabled}
                onPress={() => p.onSend(tab().id, o().label)} />}
            </Each>
          </View>
          <Composer placeholder={p.labels.placeholder} text={drafts()[tab().id] ?? ""} tools={p.composerTools}
            onChange={text => change(tab().id, text)} onSend={text => {
              const id = tab().id;
              p.onSend(id, text); change(id, "");
            }} sendLabel={p.labels.send} stopLabel={p.labels.stop} running={!!tab().running}
            onStop={() => p.onStop(tab().id)} />
        </View>}
      </If>
    </View>
  );
}

export interface SteerMessage extends Option { fromYou?: boolean; warning?: boolean; actions?: readonly Action[] }
export function Steering(p: {
  title: string; steps: readonly Step[]; messages: readonly SteerMessage[]; summary?: string;
  placeholder: string; sendLabel: string; onSend: (text: string) => void | Promise<void>;
}) {
  const draft = signal("");
  async function send() {
    const text = draft();
    if (!text.trim()) return;
    await p.onSend(text.trim());
    if (draft() === text) draft.set("");
  }
  return (
    <View class="gap-3">
      <Row title={p.title} detail={p.summary} icon="waypoints" />
      <StepTimeline label={p.title} steps={p.steps} />
      <Each of={p.messages} key={m => m.id}>{m =>
        <View class={"gap-2 rounded-xl px-3 py-2 " + (m().fromYou ? "self-end bg-primary/10" : "bg-muted")}>
          <Row title={m().label} detail={m().detail} icon={m().warning ? "triangle-alert" : m().icon}
            iconClass={m().warning ? "text-warning" : "text-muted-foreground"} />
          <If when={m().actions}>{a => <Actions actions={a()} />}</If>
        </View>}
      </Each>
      <View class="flex-row flex-wrap items-center gap-2">
        <Input value={draft()} accessibilityLabel={p.placeholder} placeholder={p.placeholder} onChange={e => draft.set(e.value)}
          class="h-11 min-w-40 flex-1 rounded-lg border border-border px-3 text-sm text-foreground" />
        <Buttons actions={[{id: "steer", label: p.sendLabel, icon: "send", variant: "primary", disabled: !draft().trim(), run: send}]} />
      </View>
    </View>
  );
}

export interface AgentPreferences { autonomy: string; toggles: Record<string, boolean>; cap: string; instructions: string }
export function AgentSettings(p: {
  levels: readonly Option[]; toggles: readonly Option[]; caps: readonly Option[]; capLabel: string; instructionsLabel: string;
  value: AgentPreferences; onChange: (prefs: AgentPreferences) => void; save: ButtonAction; reset: ButtonAction;
}) {
  function edit(patch: Partial<AgentPreferences>) { p.onChange({...p.value, ...patch}); }
  return (
    <View class="gap-3">
      <View class="flex-row flex-wrap gap-2">
        <Each of={p.levels} key={o => o.id}>{level =>
          <Chip label={level().label} detail={level().detail} active={level().id === p.value.autonomy}
            disabled={level().disabled} onPress={() => edit({autonomy: level().id})} />}</Each>
      </View>
      <Each of={p.toggles} key={o => o.id}>{o =>
        <Row title={o().label} detail={o().detail} icon={o().icon}>
          <Switch size="lg" accessibilityLabel={o().label} disabled={o().disabled} checked={!!p.value.toggles[o().id]}
            onChange={value => edit({toggles: {...p.value.toggles, [o().id]: value}})} />
        </Row>}
      </Each>
      <Row title={p.capLabel}>
        <View class="flex-row flex-wrap gap-2">
          <Each of={p.caps} key={o => o.id}>{cap =>
            <Chip label={cap().label} active={cap().id === p.value.cap} disabled={cap().disabled}
              onPress={() => edit({cap: cap().id})} />}</Each>
        </View>
      </Row>
      <Input multiline value={p.value.instructions} placeholder={p.instructionsLabel} accessibilityLabel={p.instructionsLabel}
        onChange={e => edit({instructions: e.value})} class="min-h-20 rounded-lg border border-border p-3 text-sm text-foreground" />
      <Buttons actions={[p.save, p.reset]} />
    </View>
  );
}

export interface EvalCase extends Option {
  status: "passed" | "failed" | "skipped"; time?: string; expected?: string; got?: string; source?: string; fix?: ButtonAction;
}
export function EvalResults(p: {
  title: string; cases: readonly EvalCase[]; run: ButtonAction;
  labels: Record<EvalCase["status"] | "all" | "expected" | "actual" | "empty", string>;
}) {
  const filter = signal<"all" | EvalCase["status"]>("all");
  const expanded = signal("");
  const rows = () => p.cases.filter(c => filter() === "all" || c.status === filter());
  return (
    <View class="gap-2">
      <Row title={p.title} detail={p.cases.filter(c => c.status === "passed").length + " / " + p.cases.length}>
        <Buttons actions={[p.run]} />
      </Row>
      <View class="flex-row flex-wrap gap-2">
        <Each of={["all", "passed", "failed", "skipped"] as const}>
          {key => <Chip label={p.labels[key()]} active={key() === filter()} onPress={() => filter.set(key())} />}
        </Each>
      </View>
      <If when={!rows().length}><Text class="text-sm text-muted-foreground">{p.labels.empty}</Text></If>
      <Each of={rows()} key={row => row.id}>{row =>
        <View class="gap-2 border-t border-border py-1">
          <Button expanded={expanded() === row().id} accessibilityLabel={row().label}
            class="min-h-11 flex-row items-center gap-2 rounded-lg p-2 hover:bg-muted focus-visible:ring-2"
            onPress={() => expanded.set(expanded() === row().id ? "" : row().id)}>
            <Text class="flex-1 text-sm font-medium text-foreground">{row().label}</Text>
            <Text class="text-xs tabular-nums text-muted-foreground">{row().time}</Text>
            <Badge label={p.labels[row().status]} tone={row().status === "failed" ? "danger" : row().status === "passed" ? "success" : "neutral"} />
          </Button>
          <If when={expanded() === row().id}>
            <If when={row().expected !== undefined}><Row title={p.labels.expected} detail={row().expected} /></If>
            <If when={row().got !== undefined}><Row title={p.labels.actual} detail={row().got} /></If>
            <If when={row().source}><Text class="font-mono text-xs text-muted-foreground">{row().source}</Text></If>
            <If when={row().fix}>{a => <Buttons actions={[a()]} />}</If>
          </If>
        </View>}
      </Each>
    </View>
  );
}
