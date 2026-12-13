import { Text } from "nsh-design/typography";
import { signal, View } from "nsh";
import { Button } from "nsh/base";
import { Chip, Meter, type Action } from "./parts.tsx";
import { Icon, type IconName } from "nsh-design/icons";

// Small text on a primary tint needs more contrast than a primary fill.
export const accentText = "text-[color-mix(in_srgb,var(--primary)_70%,var(--foreground))]";
export const runStyles = {
  idle:      { icon: "circle", color: "text-muted-foreground", tint: "bg-muted" },
  thinking:  { icon: "brain-circuit", color: accentText, tint: "bg-primary/10" },
  reading:   { icon: "book-open", color: accentText, tint: "bg-primary/10" },
  paused:    { icon: "circle-pause", color: "text-warning", tint: "bg-warning/10" },
  retrying:  { icon: "rotate-ccw", color: "text-warning", tint: "bg-warning/10" },
  queued:    { icon: "circle-dashed", color: "text-muted-foreground", tint: "bg-muted" },
  working:   { icon: "loader-circle", color: accentText, tint: "bg-primary/10" },
  waiting:   { icon: "clock", color: "text-warning", tint: "bg-warning/10" },
  completed: { icon: "circle-check", color: "text-success", tint: "bg-success/10" },
  failed:    { icon: "circle-alert", color: "text-destructive", tint: "bg-destructive/10" },
} as const;

export type RunState = keyof typeof runStyles;
export interface Status {
  state: RunState;
  meta?: string;
  icon?: IconName;
  /** Localized state text, also used for accessibility. */
  label: string;
}

export function AgentAvatar(props: { initials: string; name: string; icon?: IconName }) {
  return (
    <View accessible accessibilityLabel={props.name} class="size-10 items-center justify-center rounded-xl bg-primary">
      <If when={props.icon} else={<Text class="text-sm font-bold text-primary-foreground">{props.initials}</Text>}>
        {icon => <Icon name={icon()} class="text-primary-foreground" size={22} />}
      </If>
    </View>
  );
}

export function StatusPill(props: Status & {
  testID?: string; file?: string; progress?: number; action?: Action;
}) {
  const state = () => runStyles[props.state];
  return (
    <View class={props.progress === undefined ? "max-w-full shrink" : "max-w-full shrink gap-3 rounded-xl border border-border bg-card p-3"}>
      <View class="flex-row flex-wrap items-center gap-2">
        <View testID={props.testID} accessible accessibilityLabel={[props.label, props.meta].filter(Boolean).join(", ")}
          accessibilityState={{ busy: ["thinking", "reading", "working", "retrying"].includes(props.state) }}
          class={"shrink flex-row items-center gap-1.5 rounded-full px-2.5 py-1 " + state().tint}>
          <Icon name={props.icon ?? state().icon} size={14} class={state().color} />
          <Text class={"shrink text-xs font-semibold line-clamp-1 " + state().color}>{props.label}</Text>
          <If when={props.meta}>{m => <Text class="text-xs tabular-nums text-muted-foreground">{m()}</Text>}</If>
        </View>
        <If when={props.file}>{file =>
          <Text class="shrink rounded-md bg-muted px-2 py-1 font-mono text-xs text-foreground line-clamp-1">{file()}</Text>
        }</If>
        <If when={props.action}>{a => <Chip icon={a().icon} label={a().label} disabled={a().disabled} onPress={() => a().run()} />}</If>
      </View>
      <If when={props.progress !== undefined}><Meter label={props.label} value={props.progress ?? 0} /></If>
    </View>
  );
}

export interface Step {
  id: string;
  title: string;
  status: Status;
  detail?: string;
}

export function StepTimeline(props: { steps: readonly Step[]; label: string; onStep?: (step: Step) => void }) {
  return (
    <View role="list" accessibilityLabel={props.label}>
      <Each of={props.steps} key={step => step.id}>
        {(step, index) => (
          <View class="flex-row gap-3">
            <View class="w-5 items-center" accessibilityElementsHidden>
              <Icon name={step().status.icon ?? runStyles[step().status.state].icon} size={17}
                class={runStyles[step().status.state].color} />
              <If when={index() < props.steps.length - 1}>
                <View class="my-1 w-px flex-1 bg-border" />
              </If>
            </View>
            <View class="flex-1 gap-1 pb-3" accessible role={props.onStep ? "button" : undefined}
              onPress={props.onStep ? () => props.onStep?.(step()) : undefined}
              accessibilityLabel={[step().title, step().status.label, step().detail].filter(Boolean).join(", ")}>
              <Text class="text-sm font-medium text-foreground">{step().title}</Text>
              <If when={step().detail}>{detail => <Text class="text-xs text-muted-foreground">{detail()}</Text>}</If>
            </View>
          </View>
        )}
      </Each>
    </View>
  );
}

/** Inspection only. Opening the details never invokes the tool. */
export function ToolCall(props: {
  name: string; input: string; output: string; status: Status; testID?: string;
}) {
  const expanded = signal(false);
  return (
    <View class="rounded-lg border border-border">
      <Button testID={props.testID} expanded={expanded()} onPress={() => expanded.set(!expanded())}
        class="min-h-11 flex-row items-center gap-2 rounded-lg px-3 py-2 hover:bg-muted focus-visible:ring-2">
        <Icon name={expanded() ? "chevron-down" : "chevron-right"} class="text-muted-foreground" />
        <Text class="font-mono text-xs font-semibold text-foreground">{props.name}</Text>
        <Text class="flex-1 font-mono text-xs text-muted-foreground">{props.input}</Text>
        <StatusPill state={props.status.state} label={props.status.label} />
      </Button>
      <If when={expanded()}>
        <View class="border-t border-border bg-muted p-3">
          <Text class="font-mono text-xs text-foreground">{props.output}</Text>
        </View>
      </If>
    </View>
  );
}
