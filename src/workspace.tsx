import { signal, View } from "nsh";
import { Text, Input } from "nsh-design/typography";
import { Actions, Chip, Meter, Row, type Action, type Option } from "./parts.tsx";
import { accentText, StatusPill, type Status } from "./activity.tsx";

export interface Memory extends Option {
  kind?: string;
  learning?: boolean;
  tag?: string;
}

export function TeamMemory(p: {
  items: readonly Memory[];
  edit: string; save: string; remove: string; cancel?: string;
  kinds?: { all: string; options: readonly Option[] };
  create?: { label: string; onAdd: (text: string) => void };
  activity?: string;
  onSave: (id: string, text: string) => void; onRemove: (id: string) => void;
}) {
  const kind = signal<string | null>(null);
  const adding = signal(false);
  const text = signal("");
  function add() {
    if (!text().trim() || !p.create) return;
    p.create.onAdd(text().trim());
    text.set("");
    adding.set(false);
    kind.set(null);
  }
  return (
    <View class="gap-3">
      <If when={p.kinds}>{kinds =>
        <View class="flex-row flex-wrap gap-2">
          <Chip quiet label={kinds().all} active={!kind()} onPress={() => kind.set(null)} />
          <Each of={kinds().options} key={k => k.id}>
            {k => <Chip quiet label={k().label} active={kind() === k().id} disabled={k().disabled} onPress={() => kind.set(k().id)} />}
          </Each>
        </View>
      }</If>
      <Each of={p.items.filter(m => !kind() || kind() === m.kind)} key={m => m.id}>
        {m => {
          const draft = signal<string | undefined>(undefined);
          const allowed = () => !m().disabled && !m().learning;
          function save() {
            if (!allowed() || !draft()?.trim()) return;
            p.onSave(m().id, draft()!.trim());
            draft.set(undefined);
          }
          return (
            <View class="gap-2">
              <If when={draft() !== undefined && allowed()} else={
                <Row title={m().label} icon={m().learning ? "loader-circle" : m().icon ?? "brain-circuit"} detail={m().detail}>
                  <If when={m().tag}>{tag => <Text class={"rounded-full bg-primary/10 px-2 py-1 text-xs " + accentText}>{tag()}</Text>}</If>
                </Row>
              }>
                <Input class="h-11 rounded-lg bg-muted px-3 text-sm text-foreground" accessibilityLabel={p.edit}
                  value={draft()} onChange={e => draft.set(e.value)} onSubmit={save} />
              </If>
              <If when={allowed()}>
                <View class="flex-row flex-wrap gap-2">
                  <If when={draft() === undefined} else={
                    <View class="flex-row flex-wrap gap-2">
                      <Chip label={p.save} icon="check" active disabled={!draft()?.trim()} onPress={save} />
                      <Chip label={p.cancel ?? "Cancel"} icon="x" onPress={() => draft.set(undefined)} />
                    </View>
                  }>
                    <Chip quiet label={p.edit} icon="pencil" onPress={() => draft.set(m().label)} />
                    <Chip quiet label={p.remove} icon="trash-2" onPress={() => p.onRemove(m().id)} />
                  </If>
                </View>
              </If>
            </View>
          );
        }}
      </Each>
      <If when={p.create}>{create =>
        <If when={adding()} else={<Chip label={create().label} icon="plus" onPress={() => adding.set(true)} />}>
          <Input class="h-11 rounded-lg bg-muted px-3 text-sm text-foreground" placeholder={create().label}
            accessibilityLabel={create().label} value={text()} onChange={e => text.set(e.value)} onSubmit={add} />
          <View class="flex-row gap-2">
            <Chip label={p.save} active icon="check" disabled={!text().trim()} onPress={add} />
            <Chip label={p.cancel ?? "Cancel"} onPress={() => { text.set(""); adding.set(false); }} />
          </View>
        </If>
      }</If>
      <If when={p.activity}>{activity => <Row icon="sparkles" title={activity()} />}</If>
    </View>
  );
}

export interface ConnectionTool extends Option {
  level: string;
  choices: readonly (Option & { confirmation?: string })[];
  status?: Status;
}

export function ToolConnections(p: {
  tools: readonly ConnectionTool[]; onRequest: (tool: string, level: string) => void;
  confirm?: string; cancel?: string;
  connect?: { label: string; available: readonly Option[]; onConnect: (id: string) => void };
  test?: Action; report?: string;
}) {
  const menu = signal(false);
  const available = () => p.connect?.available.filter(x => !p.tools.some(t => t.id === x.id)) ?? [];
  return (
    <View class="gap-3">
      <Each of={p.tools} key={tool => tool.id}>
        {tool => {
          const pending = signal<string | undefined>(undefined);
          const choice = () => tool().choices.find(c => c.id === pending() && !c.disabled && c.id !== tool().level);
          function request(id: string) {
            if (tool().disabled || id === tool().level || !tool().choices.some(c => c.id === id && !c.disabled)) return;
            pending.set(undefined);
            p.onRequest(tool().id, id);
          }
          return (
            <View class="gap-2">
              <Row title={tool().label} detail={tool().detail} icon={tool().icon ?? "link"}>
                <If when={tool().status}>{s => <StatusPill label={s().label} state={s().state} meta={s().meta} />}</If>
              </Row>
              <View class="flex-row flex-wrap gap-2">
                <Each of={tool().choices} key={c => c.id}>
                  {c => <Chip label={c().label} active={tool().level === c().id} disabled={tool().disabled || c().disabled}
                    onPress={() => {
                      if (tool().level === c().id) pending.set(undefined);
                      else if (c().confirmation) pending.set(c().id);
                      else request(c().id);
                    }} />}
                </Each>
              </View>
              <If when={choice()?.confirmation}>{message =>
                <Row title={message()} icon="shield-check" iconClass="text-warning">
                  <Chip label={p.cancel ?? "Cancel"} onPress={() => pending.set(undefined)} />
                  <Chip label={p.confirm ?? "Confirm"} active disabled={tool().disabled}
                    onPress={() => { const target = choice(); if (target) request(target.id); }} />
                </Row>
              }</If>
            </View>
          );
        }}
      </Each>
      <View class="flex-row flex-wrap gap-2">
        <If when={p.connect && available().length}>
          <Chip label={p.connect!.label} icon="plus" expanded={menu()} onPress={() => menu.set(!menu())} />
        </If>
        <If when={p.test}>{t => <Actions actions={[t()]} />}</If>
      </View>
      <If when={menu()}>
        <Each of={available()} key={t => t.id}>
          {t => <Chip label={t().label} detail={t().detail} disabled={t().disabled} icon={t().icon}
            onPress={() => { menu.set(false); p.connect?.onConnect(t().id); }} />}
        </Each>
      </If>
      <If when={p.report}>{label => <Row title={label()} icon="activity" />}</If>
    </View>
  );
}

export interface KnowledgeSource extends Option {
  status?: Status;
  percent?: number;
  progress?: { done: number; total: number; unit: string };
  actions?: readonly Action[];
}

export function KnowledgeSources(p: { sources: readonly KnowledgeSource[]; add?: Action; summary?: string }) {
  return (
    <View class="gap-3">
      <Each of={p.sources} key={s => s.id}>
        {s => {
          const percent = () => {
            const v = s().progress;
            return v && v.total > 0 ? v.done * 100 / v.total : s().percent;
          };
          return (
            <View class="gap-2">
              <Row title={s().label} detail={s().detail} icon={s().icon ?? "database"}>
                <If when={s().status}>{state => <StatusPill state={state().state} label={state().label} />}</If>
              </Row>
              <If when={percent() !== undefined}><Meter label={s().label} value={percent() ?? 0} /></If>
              <If when={s().progress}>{g =>
                <Text class="text-xs tabular-nums text-muted-foreground">{g().done} / {g().total} {g().unit}</Text>
              }</If>
              <If when={s().actions}>{actions => <Actions actions={actions()} />}</If>
            </View>
          );
        }}
      </Each>
      <If when={p.summary}>{message => <Text class="text-xs text-muted-foreground">{message()}</Text>}</If>
      <If when={p.add}>{a => <Actions actions={[a()]} />}</If>
    </View>
  );
}
