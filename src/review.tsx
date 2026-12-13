import { Icon } from "nsh-design/icons";
import { Text, Input } from "nsh-design/typography";
import { signal, View } from "nsh";
import { Actions, Chip, type Action, type Option } from "./parts.tsx";
import { Button } from "nsh/base";

export interface PermissionDecision {
  scopes: readonly string[];
  duration?: string;
}

export interface PermissionGateProps {
  title: string;
  description: string;
  approveLabel: string;
  rejectLabel: string;
  busy: boolean;
  error?: string;
  scopes?: readonly (Option & { checked: boolean; risk?: string })[];
  onScopeChange?: (id: string, checked: boolean) => void;
  durations?: readonly Option[];
  duration?: string;
  onDurationChange?: (id: string) => void;
  onApprove: (selection: PermissionDecision) => void | Promise<void>;
  onReject: () => void | Promise<void>;
  failureLabel?: string;
  result?: { label: string; detail?: string; actions?: readonly Action[] };
  testID?: string;
}

/** The host owns the request, its pending state, and both decisions. */
export function PermissionGate(props: PermissionGateProps) {
  const sending = signal(false);
  const failed = signal(false);
  const busy = () => props.busy || sending();
  const scopes = () => (props.scopes ?? []).filter(s => s.checked && !s.disabled).map(s => s.id);
  const valid = () => (!props.scopes || scopes().length > 0)
    && (!props.durations || props.durations.some(d => !d.disabled && d.id === props.duration));
  async function decide(allow: boolean) {
    if (busy() || props.result || (allow && !valid())) return;
    failed.set(false);
    sending.set(true);
    try {
      if (allow) await props.onApprove({ scopes: scopes(), duration: props.durations ? props.duration : undefined });
      else await props.onReject();
    } catch {
      failed.set(true);
    } finally {
      sending.set(false);
    }
  }
  return (
    <View role="group" accessibilityLabel={props.title} class="gap-2 rounded-xl border border-border bg-card p-4">
      <Text role="header" class="text-sm font-semibold text-foreground">{props.title}</Text>
      <Text class="text-sm text-muted-foreground">{props.description}</Text>
      <If when={props.result} else={
        <View class="gap-2">
          <Each of={props.scopes ?? []} key={s => s.id}>
            {s => <View role="checkbox" accessible accessibilityLabel={s().label}
              accessibilityState={{checked: s().checked, disabled: !!s().disabled || busy() || !props.onScopeChange}}
              class="min-h-11 flex-row items-center gap-3 rounded-lg border border-border p-3 hover:bg-muted focus-visible:ring-2"
              onPress={() => { if (!busy() && !s().disabled) props.onScopeChange?.(s().id, !s().checked); }}>
              <Icon name={s().checked ? "square-check" : "square"} class={s().checked ? "text-primary" : "text-muted-foreground"} />
              <View class="flex-1 gap-1">
                <Text class="text-sm font-medium text-foreground">{s().label}</Text>
                <If when={s().detail}>{detail => <Text class="text-xs text-muted-foreground">{detail()}</Text>}</If>
              </View>
              <If when={s().risk}>{risk => <Text class="text-xs font-medium text-warning">{risk()}</Text>}</If>
            </View>}
          </Each>
          <If when={props.durations}>
            <View class="flex-row flex-wrap gap-2">
              <Each of={props.durations ?? []} key={d => d.id}>
                {d => <Chip label={d().label} active={props.duration === d().id}
                  disabled={d().disabled || busy() || !props.onDurationChange} onPress={() => props.onDurationChange?.(d().id)} />}
              </Each>
            </View>
          </If>
          <If when={props.error || (failed() ? props.failureLabel ?? "Decision failed. Try again." : "")}>{error => <Text role="alert" class="text-sm text-destructive">{error()}</Text>}</If>
          <View class="flex-row flex-wrap justify-end gap-2 pt-1">
            <Button testID={props.testID && props.testID + "-reject"} disabled={busy()}
              onPress={() => decide(false)}
              class="min-h-11 flex-row items-center justify-center gap-2 rounded-lg border border-border px-4 hover:bg-muted focus-visible:ring-2 disabled:opacity-50">
              <Icon name="x" class="text-foreground" />
              <Text class="text-sm font-medium text-foreground">{props.rejectLabel}</Text>
            </Button>
            <Button testID={props.testID && props.testID + "-approve"} disabled={busy() || !valid()}
              onPress={() => decide(true)}
              class="min-h-11 flex-row items-center justify-center gap-2 rounded-lg bg-primary px-4 hover:opacity-90 focus-visible:ring-2 disabled:opacity-50">
              <Icon name={busy() ? "loader-circle" : "check"} class="text-primary-foreground" />
              <Text class="text-sm font-medium text-primary-foreground">{props.approveLabel}</Text>
            </Button>
          </View>
        </View>
      }>
        {result => <View class="gap-2" accessibilityLiveRegion="polite">
          <Text class="text-sm font-medium text-foreground">{result().label}</Text>
          <If when={result().detail}>{detail => <Text class="text-xs text-muted-foreground">{detail()}</Text>}</If>
          <If when={result().actions}>{actions => <Actions actions={actions()} />}</If>
        </View>}
      </If>
    </View>
  );
}

export interface PlanItem {
  id: string;
  title: string;
  done: boolean;
  skipped?: boolean;
  detail?: string;
  state?: "working" | "retrying";
}

export function PlanReview(props: {
  title: string;
  items: readonly PlanItem[];
  phase?: "review" | "running" | "done";
  note?: string;
  edit?: { skip: string; restore: string; onChange: (item: PlanItem) => void };
  actions?: readonly Action[];
}) {
  return (
    <View class="gap-3">
      <View class="flex-row items-center gap-2">
        <Text role="header" class="flex-1 text-sm font-semibold text-foreground">{props.title}</Text>
        <Text class="text-xs tabular-nums text-muted-foreground">{props.items.filter(item => item.done && !item.skipped).length} / {props.items.filter(item => !item.skipped).length}</Text>
      </View>
      <Each of={props.items} key={item => item.id}>
        {item => (
          <View class="flex-row items-center gap-2">
            <Icon name={item().skipped ? "minus" : item().done ? "circle-check" :
              item().state === "retrying" ? "rotate-ccw" : item().state === "working" ? "loader-circle" : "circle"}
              class={item().done ? "text-success" : "text-muted-foreground"} />
            <If when={props.edit && (props.phase ?? "review") === "review" && !item().done} else={
              <View class="flex-1 gap-1">
                <Text class={item().skipped ? "text-sm text-muted-foreground line-through" : "text-sm text-foreground"}>{item().title}</Text>
                <If when={item().detail}>{detail => <Text class="text-xs text-muted-foreground">{detail()}</Text>}</If>
              </View>
            }>
              <Input value={item().title} disabled={item().skipped} accessibilityLabel={item().title}
                class="h-10 flex-1 rounded-lg bg-muted px-2 text-sm text-foreground disabled:opacity-50"
                onChange={e => props.edit?.onChange({ ...item(), title: e.value })} />
              <Chip label={item().skipped ? props.edit!.restore : props.edit!.skip}
                onPress={() => props.edit?.onChange({ ...item(), skipped: !item().skipped })} />
            </If>
          </View>
        )}
      </Each>
      <If when={props.note}>{note => <Text class="text-xs text-muted-foreground">{note()}</Text>}</If>
      <If when={props.actions}>{actions => <Actions actions={actions()} />}</If>
    </View>
  );
}
