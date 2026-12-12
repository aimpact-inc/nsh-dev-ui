import { signal, Text, View } from "nsh";
import { Button } from "nsh/base";

const states = {
  queued:    { glyph: "○", color: "text-muted-foreground" },
  working:   { glyph: "◐", color: "text-primary" },
  waiting:   { glyph: "◇", color: "text-warning" },
  completed: { glyph: "✓", color: "text-success" },
  failed:    { glyph: "×", color: "text-destructive" },
} as const;

export type RunState = keyof typeof states;
export interface Status {
  state: RunState;
  /** Localized state text, also used for accessibility. */
  label: string;
}

export function AgentAvatar(props: { initials: string; name: string }) {
  return (
    <View accessible accessibilityLabel={props.name} class="size-10 items-center justify-center rounded-xl bg-primary">
      <Text class="text-sm font-bold text-primary-foreground">{props.initials}</Text>
    </View>
  );
}

export function StatusPill(props: Status & { testID?: string }) {
  return (
    <View testID={props.testID} accessible accessibilityLabel={props.label}
      accessibilityState={{ busy: props.state === "working" }}
      class="flex-row items-center gap-1.5 rounded-full bg-muted px-2.5 py-1">
      <Text class={`text-xs font-semibold ${states[props.state].color}`}>{states[props.state].glyph}</Text>
      <Text class={`text-xs font-medium ${states[props.state].color}`}>{props.label}</Text>
    </View>
  );
}

export interface Step {
  id: string;
  title: string;
  status: Status;
  detail?: string;
}

export function StepTimeline(props: { steps: readonly Step[]; label: string }) {
  return (
    <View role="list" accessibilityLabel={props.label}>
      <Each of={props.steps} key={step => step.id}>
        {(step, index) => (
          <View class="flex-row gap-3">
            <View class="w-5 items-center" accessibilityElementsHidden>
              <Text class={`text-sm font-semibold ${states[step().status.state].color}`}>{states[step().status.state].glyph}</Text>
              <If when={index() < props.steps.length - 1}>
                <View class="my-1 w-px flex-1 bg-border" />
              </If>
            </View>
            <View class="flex-1 gap-1 pb-3" accessible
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
        <Text class="text-sm text-muted-foreground">{expanded() ? "⌄" : "›"}</Text>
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
