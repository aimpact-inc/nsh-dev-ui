import { Text } from "./typography.tsx";
import { Icon } from "./icons.tsx";
import { Animated, Canvas, cleanup, createAnimatedValue, Easing, effect, reduceMotion, signal, token, View } from "nsh";
import { Button } from "nsh/base";
import { StatusPill, StepTimeline, type Status, type Step } from "./activity.tsx";
import { SourceStack, type Citation } from "./conversation.tsx";
import { Chip, Meter, Row, type Option } from "./parts.tsx";

export type ThinkingVariant = "dots" | "spinner" | "pulse" | "bars" | "scan" | "stars";

/** The native renderer animates the display list. No JS interval or symbol font. */
export function ThinkingStates(p: { variant: ThinkingVariant; label: string }) {
  const progress = createAnimatedValue(0);
  effect(() => {
    if (reduceMotion()) {
      progress.set(0.35);
      return;
    }
    progress.set(0);
    const loop = Animated.loop(Animated.timing(progress, { toValue: 1, duration: 1200, easing: Easing.linear }));
    loop.start();
    cleanup(() => loop.stop());
  });
  const pulse = progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.65, 1, 0.65] });
  return (
    <View accessible accessibilityLabel={p.label} accessibilityState={{ busy: true }} class="flex-row items-center gap-2">
      <If when={p.variant === "stars"} else={
        <Canvas class="h-6 w-7" draw={cx => {
          cx.fillStyle = cx.strokeStyle = token("primary");
          cx.lineCap = "round";
          cx.lineWidth = 2;
          const tau = 2 * Math.PI;
          if (p.variant === "spinner") {
            cx.beginPath();
            cx.arc(14, 12, 8, progress.mul(tau), progress.mul(tau).add(4.7));
            cx.stroke();
          } else if (p.variant === "scan" || p.variant === "pulse") {
            cx.beginPath();
            cx.arc(14, 12, 3, 0, tau);
            cx.fill();
            cx.globalAlpha = p.variant === "pulse" ? pulse : progress.mul(-1).add(1);
            cx.beginPath();
            cx.arc(14, 12, p.variant === "pulse" ? pulse.mul(9) : progress.mul(6).add(4), 0, tau);
            cx.stroke();
          } else {
            for (let i = 0; i < 3; i++) {
              const shift = i * 0.16;
              const level = progress.interpolate({ inputRange: [shift, shift + 0.24, shift + 0.48], outputRange: [0.35, 1, 0.35], extrapolate: "clamp" });
              cx.globalAlpha = level;
              const x = 6 + 8 * i;
              if (p.variant === "bars") {
                cx.lineWidth = 3;
                cx.beginPath();
                cx.moveTo(x, level.mul(-8).add(12));
                cx.lineTo(x, level.mul(8).add(12));
                cx.stroke();
              } else {
                cx.beginPath();
                cx.arc(x, 12, 2.6, 0, tau);
                cx.fill();
              }
            }
          }
        }} />
      }>
        <View class="h-6 w-7 items-center justify-center" style={{ transform: [{ scale: pulse }] }}>
          <Icon name="sparkles" size={21} class="text-primary" />
        </View>
      </If>
      <Text class="flex-1 text-sm font-medium text-muted-foreground">{p.label}</Text>
    </View>
  );
}

/** A disclosure for host-provided activity summaries. */
export function Thinking(p: { label: string; active: boolean; summary: string }) {
  const expanded = signal<boolean | undefined>(undefined);
  const open = () => expanded() ?? p.active;
  return (
    <View class="gap-2">
      <Button expanded={open()} accessibilityLabel={p.label} onPress={() => expanded.set(!open())} class="min-h-10 justify-center">
        <If when={p.active} else={<View class="flex-row items-center gap-2">
          <Icon name={open() ? "chevron-down" : "chevron-right"} class="text-muted-foreground" />
          <Text class="text-sm text-muted-foreground">{p.label}</Text>
        </View>}>
          <ThinkingStates variant="spinner" label={p.label} />
        </If>
      </Button>
      <If when={open()}><Text class="text-sm text-foreground">{p.summary}</Text></If>
    </View>
  );
}

export function ReasoningTrail(p: { label: string; steps: readonly Step[]; sources?: readonly Citation[]; sourceLabel?: string }) {
  return (
    <View class="gap-2">
      <StepTimeline label={p.label} steps={p.steps} />
      <If when={p.sources?.length}><SourceStack sources={p.sources ?? []} label={p.sourceLabel ?? p.label} /></If>
    </View>
  );
}

export function StepLoader(p: { steps: readonly string[]; current: number; variant?: ThinkingVariant; done: string }) {
  const index = () => Math.max(0, Math.min(p.steps.length, p.current));
  return (
    <View class="gap-2">
      <If when={index() < p.steps.length} else={<Row title={p.done} icon="circle-check" iconClass="text-success" />}>
        <ThinkingStates label={p.steps[index()] ?? ""} variant={p.variant ?? "scan"} />
      </If>
      <Meter label={p.steps[index()] ?? p.done} value={p.steps.length ? index() * 100 / p.steps.length : 100} />
    </View>
  );
}

export interface AgentLane extends Option {
  status: Status;
  percent: number;
  handoff?: string;
}

export function ParallelAgents(p: { agents: readonly AgentLane[]; onInspect: (id: string) => void }) {
  return (
    <View class="gap-3">
      <Each of={p.agents} key={a => a.id}>
        {a => <Button class="gap-2 rounded-lg border border-border p-3" onPress={() => p.onInspect(a().id)}>
          <Row title={a().label} detail={a().detail}><StatusPill {...a().status} /></Row>
          <Meter label={a().label} value={a().percent} />
          <If when={a().handoff}>{to => <View class="flex-row items-center gap-1">
            <Icon name="arrow-right" size={14} class="text-primary" />
            <Text class="text-xs text-primary">{to()}</Text>
          </View>}</If>
        </Button>}
      </Each>
    </View>
  );
}

export interface Delegate extends Option {
  cost: number;
  children?: readonly Delegate[];
}
function total(node: Delegate): number {
  return (node.children ?? []).reduce((sum, child) => sum + total(child), node.cost);
}

export function DelegationTree(p: { root: Delegate; format: (cost: number) => string }) {
  const open = signal(true);
  return (
    <View class="gap-1">
      <Button disabled={!p.root.children?.length} expanded={p.root.children?.length ? open() : null}
        onPress={() => open.set(!open())}>
        <Row icon={p.root.children?.length ? open() ? "chevron-down" : "chevron-right" : "bot"} title={p.root.label} detail={p.root.detail}>
          <Text class="text-sm tabular-nums text-foreground">{p.format(total(p.root))}</Text>
        </Row>
      </Button>
      <If when={open() && p.root.children?.length}>
        <View class="ml-2 gap-1 border-l border-border pl-4">
          <Each of={p.root.children ?? []} key={n => n.id}>
            {child => <DelegationTree root={child()} format={p.format} />}
          </Each>
        </View>
      </If>
    </View>
  );
}

export function ApprovalQueue(p: { runs: readonly (Option & { status: Status })[]; onOpen: (id: string) => void }) {
  return (
    <View class="gap-2">
      <Each of={p.runs} key={run => run.id}>
        {run => <Button disabled={run().disabled} onPress={() => p.onOpen(run().id)} class="rounded-lg border border-border p-2 hover:bg-muted">
          <Row title={run().label} detail={run().detail}><StatusPill {...run().status} /></Row>
        </Button>}
      </Each>
    </View>
  );
}

export interface Span extends Option {
  start: number;
  duration: number;
  kind: "model" | "tool" | "app";
  tokens?: number;
  failed?: boolean;
  retry?: boolean;
  children?: readonly Span[];
}
const colors = { model: "bg-primary", tool: "bg-success", app: "bg-warning" };
const end = (steps: readonly Span[]) => steps.reduce((max, s) => Math.max(max, s.start + s.duration), 0);

function Lane(p: { span: Span; max: number; time: number; inspect?: (id: string) => void }) {
  const s = () => p.span;
  const elapsed = () => Math.max(0, Math.min(s().duration, p.time - s().start));
  return (
    <Button class="gap-1 py-1" disabled={!p.inspect} onPress={() => p.inspect?.(s().id)}>
      <Row icon={s().failed ? "circle-alert" : s().retry ? "rotate-ccw" : s().icon} title={s().label} detail={s().detail}>
        <Text class="text-xs tabular-nums text-muted-foreground">
          {s().tokens === undefined ? "" : s().tokens + " tok · "}{elapsed().toFixed(2)} s
        </Text>
      </Row>
      <View class="h-2 overflow-hidden rounded-full bg-muted">
        <View class={s().failed ? "h-full bg-destructive" : "h-full " + colors[s().kind]}
          style={{ left: `${100 * s().start / p.max}%`, width: `${100 * elapsed() / p.max}%` }} />
      </View>
    </Button>
  );
}

export function AgentRunTimeline(p: { steps: readonly Span[]; time?: number; onInspect?: (id: string) => void }) {
  const max = () => Math.max(0.001, end(p.steps));
  return (
    <View class="gap-1">
      <Each of={p.steps} key={s => s.id}>{s => <Lane span={s()} max={max()} time={p.time ?? max()} inspect={p.onInspect} />}</Each>
      <View class="flex-row justify-between">
        <Text class="text-xs text-muted-foreground">0 s</Text>
        <Text class="text-xs text-muted-foreground">{end(p.steps)} s</Text>
      </View>
    </View>
  );
}

export function TraceView(p: { spans: readonly Span[]; title: string; onInspect?: (id: string) => void }) {
  const flatten = (items: readonly Span[]): Span[] => items.flatMap(s => [s, ...flatten(s.children ?? [])]);
  const all = () => flatten(p.spans);
  const max = () => Math.max(0.001, end(all()));
  function Branch(q: { span: Span }) {
    const open = signal(true);
    return (
      <View>
        <Lane span={q.span} max={max()} time={max()} inspect={id => { open.set(!open()); p.onInspect?.(id); }} />
        <If when={open() && q.span.children?.length}>
          <View class="ml-2 border-l border-border pl-3">
            <Each of={q.span.children ?? []} key={child => child.id}>{child => <Branch span={child()} />}</Each>
          </View>
        </If>
      </View>
    );
  }
  return (
    <View>
      <Row title={p.title} detail={all().reduce((n, s) => n + (s.tokens ?? 0), 0) + " tok · " + end(all()) + " s"} />
      <Each of={p.spans} key={s => s.id}>{s => <Branch span={s()} />}</Each>
    </View>
  );
}

export function WebSearch(p: {
  queries: readonly (Option & { results: readonly Citation[] })[]; answer: string;
}) {
  return (
    <View class="gap-3">
      <Each of={p.queries} key={q => q.id}>
        {q => <SourceStack label={q().label} sources={q().results} />}
      </Each>
      <Text class="text-sm text-foreground">{p.answer}</Text>
    </View>
  );
}

export interface CommandOutput {
  id: string;
  command: string;
  status: Status;
  lines: readonly string[];
}
export function TerminalStream(p: { cwd: string; entries: readonly CommandOutput[]; tail?: number; moreLabel: string }) {
  return (
    <View class="gap-3 rounded-lg bg-muted p-3">
      <Text class="font-mono text-xs text-muted-foreground">{p.cwd}</Text>
      <Each of={p.entries} key={e => e.id}>
        {e => {
          const full = signal(false);
          const tail = () => Math.max(1, p.tail ?? 4);
          return (
            <View class="gap-2">
              <Row title={"$ " + e().command}><StatusPill {...e().status} /></Row>
              <If when={e().lines.length > tail()}>
                <Chip label={p.moreLabel + " · " + (e().lines.length - tail())} expanded={full()} onPress={() => full.set(!full())} />
              </If>
              <Text class="font-mono text-xs text-foreground">{(full() ? e().lines : e().lines.slice(-tail())).join("\n")}</Text>
            </View>
          );
        }}
      </Each>
    </View>
  );
}
