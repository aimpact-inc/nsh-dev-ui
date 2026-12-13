import { computed, signal, View } from "nsh";
import { Button } from "nsh/base";
import { Icon, type IconName } from "nsh-design/icons";
import { Input, Text } from "nsh-design/typography";
import { Actions, Chip, IconButton, Row, type Action, type Option } from "../parts.tsx";
import { Badge, Buttons, type ButtonAction } from "./controls.tsx";

export * from "./kanban.tsx";
export * from "./team.tsx";

export function WorkspaceRail(p: {
  label: string; items: readonly (Option & { icon: IconName; badge?: string })[];
  value: string; onChange: (id: string) => void; recent?: readonly Action[];
  labels: { expand: string; collapse: string; recent: string }; expanded?: boolean; onExpand?: (expanded: boolean) => void;
}) {
  const local = signal(true);
  const expanded = () => p.expanded ?? local();
  return (
    <View role="toolbar" accessibilityLabel={p.label}
      class={(expanded() ? "w-56 " : "w-14 ") + "gap-1 rounded-xl border border-border bg-card p-1"}>
      <View class="flex-row items-center justify-end px-1">
        <If when={expanded()}><Text class="flex-1 px-2 text-sm font-semibold text-foreground">{p.label}</Text></If>
        <IconButton compact icon="panels-top-left" label={expanded() ? p.labels.collapse : p.labels.expand}
          expanded={expanded()} onPress={() => {
            const next = !expanded(); local.set(next); p.onExpand?.(next);
          }} />
      </View>
      <Each of={p.items} key={o => o.id}>{o =>
        <Button accessibilityLabel={[o().label, o().badge].filter(Boolean).join(", ")}
          selected={p.value === o().id} disabled={o().disabled} onPress={() => p.onChange(o().id)}
          class="min-h-11 flex-row items-center justify-center gap-2 rounded-lg px-2 hover:bg-muted selected:bg-primary/10 disabled:opacity-50 focus-visible:ring-2">
          <Icon name={o().icon} size={18} class={p.value === o().id ? "text-primary" : "text-muted-foreground"} />
          <If when={expanded()}>
            <Text class={"flex-1 text-sm font-medium " + (p.value === o().id ? "text-primary" : "text-foreground")}>{o().label}</Text>
            <If when={o().badge}><Badge label={o().badge!} /></If>
          </If>
        </Button>}
      </Each>
      <If when={expanded() && p.recent?.length}>
        <Text class="mt-2 border-t border-border px-2 pt-2 text-xs text-muted-foreground">{p.labels.recent}</Text>
        <Each of={p.recent ?? []} key={r => r.id}>{r =>
          <Chip quiet label={r().label} icon={r().icon} disabled={r().disabled} onPress={() => r().run()} />}</Each>
      </If>
    </View>
  );
}

export interface DetailRow extends Option {
  value?: string; tags?: readonly string[];
  select?: { value: string; options: readonly Option[]; onChange: (id: string) => void };
}
export function DetailsPanel(p: {
  title: string; kind?: string; copy?: ButtonAction;
  sections: readonly (Option & {rows: readonly DetailRow[]; collapsed?: boolean})[];
}) {
  const collapsed = signal<Record<string, boolean>>({});
  return (
    <View class="gap-2">
      <Row title={p.title} detail={p.kind}>
        <If when={p.copy}>{a => <Buttons actions={[a()]} />}</If>
      </Row>
      <Each of={p.sections} key={s => s.id}>{section => {
        const closed = () => collapsed()[section().id] ?? !!section().collapsed;
        return (
          <View class="border-t border-border">
            <Button expanded={!closed()} accessibilityLabel={section().label}
              class="min-h-11 flex-row items-center gap-2 rounded-lg px-2 hover:bg-muted focus-visible:ring-2"
              onPress={() => collapsed.set({...collapsed(), [section().id]: !closed()})}>
              <Icon name={closed() ? "chevron-right" : "chevron-down"} class="text-muted-foreground" />
              <Text class="text-sm font-semibold text-foreground">{section().label}</Text>
            </Button>
            <If when={!closed()}>
              <Each of={section().rows} key={r => r.id}>{r =>
                <Row title={r().label} detail={r().detail} icon={r().icon}>
                  <If when={r().value}><Text class="shrink text-sm text-foreground">{r().value}</Text></If>
                  <Each of={r().tags ?? []}>{tag => <Badge label={tag()} />}</Each>
                  <If when={r().select}>{choice =>
                    <View class="flex-row flex-wrap gap-1">
                      <Each of={choice().options} key={o => o.id}>{o =>
                        <Chip label={o().label} active={o().id === choice().value} disabled={r().disabled || o().disabled}
                          onPress={() => choice().onChange(o().id)} />}
                      </Each>
                    </View>}
                  </If>
                </Row>}
              </Each>
            </If>
          </View>
        );
      }}</Each>
    </View>
  );
}

export interface AccountRow extends Option { plan: string; seats: number; health: number; revenue: string }
export function AccountTable(p: {
  accounts: readonly AccountRow[]; plans: readonly Option[]; placeholder: string;
  labels: { all: string; empty: string; health: string; seats: string; revenue: string; clear: string };
  action?: { label: string; run: (account: AccountRow) => void };
}) {
  const query = signal("");
  const plan = signal("");
  const selection = signal("");
  const rows = computed(() => p.accounts.filter(a =>
    (!plan() || a.plan === plan()) && a.label.toLowerCase().includes(query().trim().toLowerCase())));
  return (
    <View class="gap-2">
      <View class="flex-row items-center gap-2 rounded-lg bg-muted pl-3">
        <Icon name="search" class="text-muted-foreground" />
        <Input class="h-11 flex-1 text-sm text-foreground" accessibilityLabel={p.placeholder}
          placeholder={p.placeholder} value={query()} onChange={e => query.set(e.value)} />
        <If when={query()}><IconButton icon="x" label={p.labels.clear} onPress={() => query.set("")} /></If>
      </View>
      <View class="flex-row flex-wrap gap-2">
        <Chip label={p.labels.all} active={!plan()} onPress={() => plan.set("")} />
        <Each of={p.plans} key={o => o.id}>
          {o => <Chip label={o().label} active={plan() === o().id} onPress={() => plan.set(o().id)} />}
        </Each>
      </View>
      <If when={!rows().length}><Text class="py-3 text-sm text-muted-foreground">{p.labels.empty}</Text></If>
      <Each of={rows()} key={a => a.id}>
        {a =>
          <View class="gap-2 border-t border-border py-2">
            <Button expanded={selection() === a().id} accessibilityLabel={a().label}
              class="min-h-11 flex-row items-center gap-3 rounded-lg p-2 hover:bg-muted focus-visible:ring-2"
              onPress={() => selection.set(selection() === a().id ? "" : a().id)}>
              <View class="flex-1 gap-1">
                <Text class="text-sm font-medium text-foreground">{a().label}</Text>
                <Text class="text-xs text-muted-foreground">{p.plans.find(o => o.id === a().plan)?.label ?? a().plan} · {a().seats} {p.labels.seats}</Text>
              </View>
              <View class="gap-1">
                <Text class="text-right text-sm font-semibold tabular-nums text-foreground">{a().revenue}</Text>
                <Text class="text-xs text-muted-foreground">{p.labels.revenue}</Text>
              </View>
              <Icon name={selection() === a().id ? "chevron-up" : "chevron-down"} />
            </Button>
            <If when={selection() === a().id}>
              <Row title={p.labels.health + " · " + a().health} detail={a().detail}>
                <If when={p.action}>{act => <Chip label={act().label} disabled={a().disabled} onPress={() => act().run(a())} />}</If>
              </Row>
            </If>
          </View>}
      </Each>
    </View>
  );
}

export interface TaskRow extends Option { status: string; agent: string; cost: number; updated: number }
export function TaskTable(p: {
  title: string; tasks: readonly TaskRow[]; selected: readonly string[]; onSelect: (ids: string[]) => void;
  labels: { name: string; cost: string; updated: string; all: string; empty: string; selected: string };
  formatCost: (n: number) => string; formatTime: (n: number) => string;
  onOpen?: (task: TaskRow) => void; actions?: readonly Action[]; emptyAction?: Action;
}) {
  const sort = signal<"name" | "cost" | "updated">("updated");
  const asc = signal(false);
  const enabled = computed(() => p.tasks.filter(t => !t.disabled).map(t => t.id));
  const picked = () => enabled().filter(id => p.selected.includes(id));
  const all = () => !!enabled().length && enabled().length === picked().length;
  const rows = computed(() => {
    const key = sort();
    return [...p.tasks].sort((a,b) => (asc() ? 1 : -1) * (key === "name" ?
      a.label.localeCompare(b.label) : a[key] - b[key]));
  });
  const others = () => p.selected.filter(id => !enabled().includes(id));
  const toggle = (id: string) => p.onSelect(p.selected.includes(id) ? p.selected.filter(v => v !== id) : [...p.selected, id]);
  return (
    <View class="gap-2">
      <Row title={p.title} detail={picked().length + " " + p.labels.selected} />
      <View class="flex-row flex-wrap gap-1">
        <IconButton icon={all() ? "square-check" : "square"} label={p.labels.all} disabled={!enabled().length}
          active={all()} onPress={() => p.onSelect(all() ? others() : [...others(), ...enabled()])} />
        <Each of={["name", "cost", "updated"] as const}>{key =>
          <Chip active={sort() === key()} quiet label={p.labels[key()]}
            icon={sort() === key() ? asc() ? "arrow-up" : "arrow-down" : undefined}
            onPress={() => { asc.set(sort() === key() ? !asc() : key() === "name"); sort.set(key()); }} />}
        </Each>
      </View>
      <If when={!rows().length}>
        <Row title={p.labels.empty}><If when={p.emptyAction}>{a => <Actions actions={[a()]} />}</If></Row>
      </If>
      <Each of={rows()} key={r => r.id}>
        {r =>
          <View class="flex-row items-center gap-2 border-t border-border py-1.5">
            <IconButton icon={p.selected.includes(r().id) ? "square-check" : "square"}
              label={p.labels.selected + " " + r().label} disabled={r().disabled}
              active={p.selected.includes(r().id)} onPress={() => toggle(r().id)} />
            <Button class="flex-1 flex-row flex-wrap items-center gap-2 rounded-lg px-1 py-1.5 hover:bg-muted focus-visible:ring-2"
              disabled={r().disabled} onPress={() => p.onOpen ? p.onOpen(r()) : toggle(r().id)}>
              <View class="min-w-24 flex-1 gap-1">
                <Text class="text-sm font-medium text-foreground">{r().label}</Text>
                <Text class="text-xs text-muted-foreground">{r().agent} · {p.formatTime(r().updated)}</Text>
              </View>
              <Badge label={r().status} />
              <Text class="text-sm tabular-nums text-foreground">{p.formatCost(r().cost)}</Text>
            </Button>
          </View>}
      </Each>
      <If when={picked().length && p.actions}><Actions actions={p.actions ?? []} /></If>
    </View>
  );
}
