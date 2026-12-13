import { Text } from "nsh-design/typography";
import { Icon } from "nsh-design/icons";
import { Animated, Canvas, cleanup, createAnimatedValue, Easing, effect, reduceMotion, signal, token, View } from "nsh";
import { Button } from "nsh/base";
import { StepTimeline, type Step } from "./activity.tsx";
import { SourceStack, type Citation } from "./sources.tsx";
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

/** Activity summaries and structured steps come from the host. */
export function Thinking(p: {
  label: string; active: boolean; summary: string; steps?: readonly Step[];
  elapsed?: string; onOpenChange?: (open: boolean) => void; open?: boolean;
}) {
  const expanded = signal<boolean | undefined>(undefined);
  const open = () => p.open ?? expanded() ?? p.active;
  function toggle() {
    const next = !open();
    expanded.set(next);
    p.onOpenChange?.(next);
  }
  return (
    <View class="gap-2">
      <Button expanded={open()} accessibilityLabel={p.label} onPress={toggle}
        class="min-h-10 flex-row items-center gap-2 rounded-lg hover:bg-muted focus-visible:ring-2">
        <View class="flex-1">
          <If when={p.active} else={<Text class="text-sm font-medium text-foreground">{p.label}</Text>}>
            <ThinkingStates variant="spinner" label={p.label} />
          </If>
        </View>
        <If when={p.elapsed}>{t => <Text class="text-xs tabular-nums text-muted-foreground">{t()}</Text>}</If>
        <Icon name={open() ? "chevron-down" : "chevron-right"} class="text-muted-foreground" />
      </Button>
      <If when={open()}>
        <Text class="text-sm leading-5 text-muted-foreground">{p.summary}</Text>
        <If when={p.steps?.length}><StepTimeline label={p.label} steps={p.steps ?? []} /></If>
      </If>
    </View>
  );
}

export function ReasoningTrail(p: {
  label: string; steps: readonly Step[];
  sources?: readonly Citation[]; sourceLabel?: string;
  notes?: readonly Option[]; edits?: readonly Option[];
  labels?: { plan: string; notes: string; sources: string; edits: string }; empty?: string;
}) {
  type Page = "plan" | "notes" | "sources" | "edits";
  const page = signal<Page>("plan");
  const expanded = signal(true);
  const rows = () => (page() === "edits" ? p.edits : p.notes) ?? [];
  return (
    <View class="gap-2">
      <Button expanded={expanded()} accessibilityLabel={p.label} onPress={() => expanded.set(!expanded())}
        class="min-h-10 flex-row items-center gap-2 rounded-lg hover:bg-muted focus-visible:ring-2">
        <Icon name={expanded() ? "chevron-down" : "chevron-right"} class="text-muted-foreground" />
        <Text class="text-sm font-medium text-foreground">{p.label}</Text>
      </Button>
      <If when={expanded()}>
        <If when={p.labels}>{labels =>
          <View class="flex-row flex-wrap gap-2">
            <Each of={["plan","notes","sources","edits"] as const} key={key => key}>
              {key => <Chip active={page() === key()} label={labels()[key()]} onPress={() => page.set(key())} />}
            </Each>
          </View>
        }</If>
        <If when={page() === "plan"}><StepTimeline label={p.label} steps={p.steps} /></If>
        <If when={(!p.labels && p.sources?.length) || page() === "sources"}>
          <SourceStack sources={p.sources ?? []} label={p.sourceLabel ?? p.labels?.sources ?? p.label} />
        </If>
        <If when={page() === "notes" || page() === "edits"}>
          <Each of={rows()} key={row => row.id}>
            {row => <Row icon={row().icon ?? (page() === "notes" ? "sticky-note" : "file-diff")}
              title={row().label} detail={row().detail} />}
          </Each>
          <If when={!rows().length}><Text class="text-sm text-muted-foreground">{p.empty}</Text></If>
        </If>
      </If>
    </View>
  );
}

export function StepLoader(p: {
  steps: readonly string[]; current: number; variant?: ThinkingVariant; done: string;
  open?: boolean; onOpenChange?: (open: boolean) => void;
}) {
  const index = () => Math.max(0, Math.min(p.steps.length, Math.floor(p.current)));
  const label = () => p.steps[index()] ?? p.done;
  const expanded = signal(false);
  const open = () => p.open ?? expanded();
  function toggle() {
    const next = !open();
    expanded.set(next);
    p.onOpenChange?.(next);
  }
  return (
    <View class="gap-3">
      <Button class="min-h-10 flex-row items-center gap-2 rounded-lg hover:bg-muted focus-visible:ring-2"
        accessibilityLabel={label()} expanded={open()} onPress={toggle}>
        <View class="flex-1">
          <If when={index() < p.steps.length} else={<Row title={p.done} icon="circle-check" iconClass="text-success" />}>
            <ThinkingStates label={label()} variant={p.variant ?? "scan"} />
          </If>
        </View>
        <Text class="text-xs tabular-nums text-muted-foreground">{index()} / {p.steps.length}</Text>
        <Icon name="chevron-down" class="text-muted-foreground" />
      </Button>
      <Meter label={label()} value={p.steps.length ? index() * 100 / p.steps.length : 100} />
      <If when={open()}>
        <StepTimeline label={label()} steps={p.steps.map((title, i) => ({
          id: String(i), title, status: {state: i < index() ? "completed" : i === index() ? "working" : "queued", label: title}
        }))} />
      </If>
    </View>
  );
}
