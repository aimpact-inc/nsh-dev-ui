import { computed, signal, View } from "nsh";
import { Button } from "nsh/base";
import { Text } from "nsh-design/typography";
import { Icon, type IconName } from "nsh-design/icons";
import { Row, type Option } from "./parts.tsx";

export interface Span extends Option {
  /** Seconds from the start of the run, including for nested spans. */
  start: number;
  duration: number;
  kind: "model" | "tool" | "app" | "agent" | "retrieval";
  tokens?: number;
  cost?: number;
  failed?: boolean;
  retry?: boolean;
  children?: readonly Span[];
}

const kinds = {
  model: { color: "bg-primary", icon: "brain-circuit" },
  tool: { color: "bg-success", icon: "square-terminal" },
  app: { color: "bg-warning", icon: "blocks" },
  agent: { color: "bg-primary", icon: "bot" },
  retrieval: { color: "bg-success", icon: "database" },
} as const satisfies Record<Span["kind"], { color: string; icon: IconName }>;

function seconds(value: number) {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}
function end(spans: readonly Span[]) {
  return spans.reduce((max, span) => Math.max(max, seconds(span.start) + seconds(span.duration)), 0);
}

interface Axis {
  time?: number;
  slowAfter?: number;
  onInspect?: (id: string) => void;
  formatCost?: (value: number) => string;
}

function Lane(p: Axis & {
  span: Span; max: number; depth?: number; expanded?: boolean;
}) {
  const s = () => p.span;
  const start = () => seconds(s().start);
  const duration = () => seconds(s().duration);
  const elapsed = () => p.time === undefined ? duration() : Math.max(0, Math.min(duration(), seconds(p.time) - start()));
  const percent = (n: number) => `${Math.min(100, n * 100 / (p.max || 1))}%` as const;
  const slow = () => s().kind === "tool" && elapsed() > (p.slowAfter ?? 2);
  const detail = () => [
    s().tokens === undefined ? "" : s().tokens + " tok",
    s().cost === undefined || !p.formatCost ? "" : p.formatCost(s().cost!),
    elapsed().toFixed(2) + " s",
  ].filter(Boolean).join(" · ");
  return (
    <If when={p.time === undefined || start() <= seconds(p.time)}>
      <Button class="gap-1 rounded-lg py-1 hover:bg-muted focus-visible:ring-2" disabled={!p.onInspect}
        accessibilityLabel={s().label} expanded={p.expanded} onPress={() => p.onInspect?.(s().id)}>
        <View class="flex-row items-center gap-1" style={{ paddingLeft: Math.min(p.depth ?? 0, 6) * 14 }}>
          <If when={p.expanded !== undefined}>
            <Icon name={p.expanded ? "chevron-down" : "chevron-right"} class="text-muted-foreground" />
          </If>
          <View class="flex-1">
            <Row icon={s().failed ? "circle-alert" : s().retry ? "rotate-ccw" : s().icon ?? kinds[s().kind].icon}
              iconClass={s().failed ? "text-destructive" : "text-muted-foreground"} title={s().label} detail={s().detail}>
              <Text class={"text-xs tabular-nums " + (slow() ? "text-warning" : "text-muted-foreground")}>{detail()}</Text>
            </Row>
          </View>
        </View>
        <View class="h-2 overflow-hidden rounded-full bg-muted">
          <View class={s().failed ? "h-full bg-destructive" : "h-full " + kinds[s().kind].color}
            style={{ left: percent(start()), width: percent(elapsed()) }} />
          <If when={p.time !== undefined}>
            <View class="absolute top-0 h-full w-px bg-foreground" style={{ left: percent(seconds(p.time ?? 0)) }} />
          </If>
        </View>
      </Button>
    </If>
  );
}

function AxisLabels(p: { max: number }) {
  return (
    <View class="flex-row justify-between">
      <Text class="text-xs tabular-nums text-muted-foreground">0 s</Text>
      <Text class="text-xs tabular-nums text-muted-foreground">{p.max} s</Text>
    </View>
  );
}

export function AgentRunTimeline(p: Axis & { steps: readonly Span[] }) {
  const max = computed(() => end(p.steps));
  return (
    <View class="gap-1">
      <Each of={p.steps} key={s => s.id}>
        {s => <Lane span={s()} max={max()} time={p.time} onInspect={p.onInspect}
          formatCost={p.formatCost} slowAfter={p.slowAfter} />}
      </Each>
      <AxisLabels max={max()} />
    </View>
  );
}

export function TraceView(p: Axis & { spans: readonly Span[]; title: string }) {
  const flatten = (items: readonly Span[]): Span[] => items.flatMap(s => [s, ...flatten(s.children ?? [])]);
  const all = computed(() => flatten(p.spans));
  const max = computed(() => end(all()));
  const shown = () => all().filter(s => p.time === undefined || seconds(s.start) <= seconds(p.time));
  const total = () => [
    shown().reduce((n, s) => n + (s.tokens ?? 0), 0) + " tok",
    p.formatCost?.(shown().reduce((n, s) => n + (s.cost ?? 0), 0)),
    (p.time === undefined ? max() : Math.min(max(), seconds(p.time))) + " s",
  ].filter(Boolean).join(" · ");
  function Branch(q: { span: Span; depth: number }) {
    const open = signal(true);
    const hasChildren = () => !!q.span.children?.length;
    return (
      <If when={p.time === undefined || seconds(q.span.start) <= seconds(p.time)}>
        <Lane span={q.span} max={max()} time={p.time} depth={q.depth} formatCost={p.formatCost} slowAfter={p.slowAfter}
          expanded={hasChildren() ? open() : undefined} onInspect={hasChildren() ? id => {
            open.set(!open());
            p.onInspect?.(id);
          } : p.onInspect} />
        <If when={open() && hasChildren()}>
          <Each of={q.span.children ?? []} key={child => child.id}>
            {child => <Branch span={child()} depth={q.depth + 1} />}
          </Each>
        </If>
      </If>
    );
  }
  return (
    <View class="gap-1">
      <Row icon="list-tree" title={p.title} detail={total()} />
      <Each of={p.spans} key={s => s.id}>{s => <Branch span={s()} depth={0} />}</Each>
      <AxisLabels max={max()} />
    </View>
  );
}
