import { computed, signal, View } from "nsh";
import { Button } from "nsh/base";
import { Text } from "nsh-design/typography";
import { Icon } from "nsh-design/icons";
import { StatusPill, type Status } from "./activity.tsx";
import { Actions, Chip, Meter, Row, type Action, type Option } from "./parts.tsx";

export interface AgentLane extends Option {
  status: Status;
  percent: number;
  handoff?: string;
  log?: readonly Option[];
  actions?: readonly Action[];
}

export function ParallelAgents(p: {
  agents: readonly AgentLane[]; onInspect?: (id: string) => void;
  title?: string; controls?: readonly Action[];
}) {
  const expanded = signal<string | null>(null);
  return (
    <View class="gap-3">
      <If when={p.title}>{title =>
        <Row title={title()} icon="users-round"><Actions actions={p.controls ?? []} /></Row>
      }</If>
      <Each of={p.agents} key={a => a.id}>
        {a => {
          const open = () => expanded() === a().id;
          return (
            <View class="gap-2 rounded-xl border border-border p-3">
              <Button class="gap-2 rounded-lg hover:bg-muted focus-visible:ring-2"
                accessibilityLabel={a().label} expanded={a().log?.length ? open() : null} disabled={a().disabled}
                onPress={() => { expanded.set(open() ? null : a().id); p.onInspect?.(a().id); }}>
                <Row title={a().label} detail={a().detail} icon={a().icon ?? "bot"}>
                  <StatusPill state={a().status.state} label={a().status.label} icon={a().status.icon} meta={a().status.meta} />
                  <If when={a().log?.length}>
                    <Icon name={open() ? "chevron-down" : "chevron-right"} class="text-muted-foreground" />
                  </If>
                </Row>
                <Meter label={a().label} value={a().percent} />
                <If when={a().handoff}>{to => <View class="flex-row items-center gap-1">
                  <Icon name="arrow-right" size={14} class="text-primary" />
                  <Text class="text-xs text-primary">{to()}</Text>
                </View>}</If>
              </Button>
              <If when={open()}>
                <Each of={a().log ?? []} key={event => event.id}>
                  {event => <Row title={event().label} detail={event().detail} icon={event().icon ?? "clock"} />}
                </Each>
                <If when={a().actions}>{actions => <Actions actions={actions()} />}</If>
              </If>
            </View>
          );
        }}
      </Each>
    </View>
  );
}

export interface Delegate extends Option {
  /** This agent's own cost. Children contribute their individual totals. */
  cost: number;
  status?: Status;
  children?: readonly Delegate[];
  actions?: readonly Action[];
}

interface Branch extends Delegate { total: number; children: Branch[] }

function rollup(node: Delegate): Branch {
  const children = (node.children ?? []).map(rollup);
  const total = children.reduce((sum, child) => sum + child.total, node.cost);
  return { ...node, total, children };
}

export function DelegationTree(p: {
  root: Delegate; format: (cost: number) => string; onInspect?: (id: string) => void;
}) {
  const tree = computed(() => rollup(p.root));
  function Node(q: { item: Branch }) {
    const open = signal(true);
    return (
      <View class="gap-1">
        <Button disabled={q.item.disabled || (!q.item.children.length && !p.onInspect)}
          expanded={q.item.children.length ? open() : null} accessibilityLabel={q.item.label}
          class="min-h-10 justify-center rounded-lg hover:bg-muted focus-visible:ring-2"
          onPress={() => {
            if (q.item.children.length) open.set(!open());
            p.onInspect?.(q.item.id);
          }}>
          <Row icon={q.item.children.length ? open() ? "chevron-down" : "chevron-right" : "bot"}
            title={q.item.label} detail={q.item.detail}>
            <If when={q.item.status}>{status => <StatusPill state={status().state} label={status().label} icon={status().icon} meta={status().meta} />}</If>
            <Text class="text-sm tabular-nums text-foreground">{p.format(q.item.total)}</Text>
          </Row>
        </Button>
        <If when={open()}>
          <If when={q.item.actions}>{actions => <Actions actions={actions()} />}</If>
          <If when={q.item.children.length}>
            <View class="ml-2 gap-1 border-l border-border pl-4">
              <Each of={q.item.children} key={n => n.id}>
                {child => <Node item={child()} />}
              </Each>
            </View>
          </If>
        </If>
      </View>
    );
  }
  return <Node item={tree()} />;
}

export interface QueueEntry extends Option {
  status: Status;
  agent?: string;
  action?: Action;
  group?: "needs" | "running" | "done";
}

export function ApprovalQueue(p: {
  runs: readonly QueueEntry[]; onOpen: (id: string) => void;
  labels?: { needs: string; running: string; done: string }; empty?: string;
}) {
  function group(run: QueueEntry) {
    if (run.group) return run.group;
    switch (run.status.state) {
      case "waiting": case "paused": case "failed": return "needs";
      case "completed": return "done";
      default: return "running";
    }
  }
  return (
    <View class="gap-3">
      <If when={!p.runs.length}><Text class="text-sm text-muted-foreground">{p.empty}</Text></If>
      <Each of={["needs", "running", "done"] as const} key={key => key}>
        {key => {
          const entries = () => p.runs.filter(run => group(run) === key());
          return (
            <If when={entries().length}>
              <View class="gap-2">
                <If when={p.labels}>{labels =>
                  <Text role="header" class="text-xs font-semibold text-muted-foreground">{labels()[key()]} · {entries().length}</Text>
                }</If>
                <Each of={entries()} key={run => run.id}>
                  {run => <View class="flex-row flex-wrap items-center gap-2 rounded-lg border border-border p-2">
                    <Button disabled={run().disabled} accessibilityLabel={run().label} onPress={() => p.onOpen(run().id)}
                      class="min-w-44 flex-1 rounded-lg hover:bg-muted focus-visible:ring-2">
                      <Row title={run().label} icon={run().icon ?? "bot"} detail={[run().agent, run().detail].filter(Boolean).join(" · ")}>
                        <StatusPill state={run().status.state} label={run().status.label} icon={run().status.icon} meta={run().status.meta} />
                      </Row>
                    </Button>
                    <If when={run().action}>{a => <Chip active label={a().label} disabled={run().disabled || a().disabled}
                      icon={a().icon} onPress={() => a().run()} />}</If>
                  </View>}
                </Each>
              </View>
            </If>
          );
        }}
      </Each>
    </View>
  );
}
