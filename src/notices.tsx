import { cleanup, computed, createAnimatedValue, effect, signal, View } from "nsh";
import { StepTimeline, type Step } from "./activity.tsx";
import { Actions, Chip, IconButton, Meter, Row, type Action, type Option } from "./parts.tsx";

const styles = {
  working: { icon: "loader-circle", color: "text-primary" },
  error:   { icon: "circle-alert", color: "text-destructive" },
  warning: { icon: "triangle-alert", color: "text-warning" },
  success: { icon: "circle-check", color: "text-success" },
  stopped: { icon: "circle-pause", color: "text-muted-foreground" },
  info:    { icon: "info", color: "text-primary" },
} as const;

export interface Notice extends Option {
  action?: Action;
  progress?: number;
  tone?: keyof typeof styles;
  timeline?: { label: string; steps: readonly Step[] };
  stop?: Action;
  /** Positive milliseconds. The timer is held while inspecting the notice. */
  duration?: number;
}

interface DismissProps {
  dismissLabel: string;
  onDismiss: (id: string) => void;
  paused?: boolean;
}

export function Toast(p: DismissProps & { notice: Notice }) {
  const open = signal(false);
  const hover = signal(false);
  const drag = createAnimatedValue(0);
  const style = () => styles[p.notice.tone ?? "info"];
  const stop = () => p.notice.tone === "working" ? p.notice.stop : undefined;
  const duration = computed(() => p.notice.duration);
  const id = computed(() => p.notice.id);
  const paused = computed(() => !!p.paused || open() || hover() || !!stop());
  let remaining = 0;
  effect(() => {
    void id();
    remaining = duration() ?? 0;
    open.set(false);
  });
  effect(() => {
    const current = id();
    void duration();
    if (paused() || !(remaining > 0 && Number.isFinite(remaining))) return;
    const start = Date.now();
    const timer = setTimeout(() => p.onDismiss(current), remaining);
    cleanup(() => {
      clearTimeout(timer);
      remaining = Math.max(1, remaining - (Date.now() - start));
    });
  });
  return (
    <View accessibilityLiveRegion="polite" class="gap-2 rounded-xl border border-border bg-card p-3 shadow-sm"
      onMouseEnter={() => hover.set(true)} onMouseLeave={() => hover.set(false)}
      style={{transform: [{translateX: drag}]}} pan={{x: drag}}
      onPanEnd={e => {
        drag.set(0);
        if (!e.cancelled && Math.abs(e.translation.x) > Math.max(72, Math.abs(e.translation.y))) p.onDismiss(p.notice.id);
      }}>
      <Row title={p.notice.label} icon={p.notice.icon ?? style().icon} iconClass={style().color} detail={p.notice.detail}>
        <If when={p.notice.timeline}>{t =>
          <IconButton compact icon={open() ? "chevron-up" : "chevron-down"} label={t().label}
            expanded={open()} onPress={() => open.set(!open())} />
        }</If>
        <If when={stop()} else={<IconButton compact icon="x" label={p.dismissLabel} onPress={() => p.onDismiss(p.notice.id)} />}>
          {action => <Chip icon="square" label={action().label} disabled={action().disabled} onPress={() => action().run()} />}
        </If>
      </Row>
      <If when={p.notice.progress !== undefined}><Meter value={p.notice.progress!} label={p.notice.label} /></If>
      <If when={open() ? p.notice.timeline : undefined}>{t =>
        <View class="border-t border-border pt-3"><StepTimeline label={t().label} steps={t().steps} /></View>
      }</If>
      <If when={p.notice.action}>{a => <Actions actions={[a()]} />}</If>
    </View>
  );
}

/** Oldest first in the model. Keep hidden rows mounted so durations keep running. */
export function ToastStack(p: DismissProps & {
  notices: readonly Notice[]; expandLabel: string;
  /** Disable for inline stacks where hovering would shift other controls under the pointer. */
  expandOnHover?: boolean;
}) {
  const expanded = signal(false);
  const hover = signal(false);
  const visible = () => p.notices.length > 1 && (expanded() || (p.expandOnHover !== false && hover()));
  effect(() => { if (p.notices.length < 2) expanded.set(false); });
  return (
    <View class="gap-2" onMouseEnter={() => hover.set(true)} onMouseLeave={() => hover.set(false)}>
      <Each of={[...p.notices].reverse()} key={n => n.id}>
        {(n, index) => <View class={index() === 0 || visible() ? "" : "hidden"}>
          <Toast notice={n()} paused={p.paused || hover() || visible()} dismissLabel={p.dismissLabel} onDismiss={p.onDismiss} />
        </View>}
      </Each>
      <If when={p.notices.length > 1}>
        <Chip label={p.expandLabel + " · " + p.notices.length} icon={visible() ? "chevron-up" : "chevron-down"}
          expanded={visible()} onPress={() => expanded.set(!expanded())} />
      </If>
    </View>
  );
}
