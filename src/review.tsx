import { Icon } from "./icons.tsx";
import { Text, Input } from "./typography.tsx";
import { View } from "nsh";
import { Actions, Chip, type Action } from "./parts.tsx";
import { Button } from "nsh/base";

export interface PermissionGateProps {
  title: string;
  description: string;
  approveLabel: string;
  rejectLabel: string;
  busy: boolean;
  error?: string;
  onApprove: () => void;
  onReject: () => void;
  testID?: string;
}

/** The host owns the request, its pending state, and both decisions. */
export function PermissionGate(props: PermissionGateProps) {
  return (
    <View role="group" accessibilityLabel={props.title} class="gap-2 rounded-xl border border-border bg-card p-4">
      <Text role="header" class="text-sm font-semibold text-foreground">{props.title}</Text>
      <Text class="text-sm text-muted-foreground">{props.description}</Text>
      <If when={props.error}>{error => <Text role="alert" class="text-sm text-destructive">{error()}</Text>}</If>
      <View class="flex-row flex-wrap justify-end gap-2 pt-1">
        <Button testID={props.testID && props.testID + "-reject"} disabled={props.busy}
          onPress={() => { if (!props.busy) props.onReject(); }}
          class="min-h-11 flex-row items-center justify-center gap-2 rounded-lg border border-border px-4 hover:bg-muted focus-visible:ring-2 disabled:opacity-50">
          <Icon name="x" class="text-foreground" />
          <Text class="text-sm font-medium text-foreground">{props.rejectLabel}</Text>
        </Button>
        <Button testID={props.testID && props.testID + "-approve"} disabled={props.busy}
          onPress={() => { if (!props.busy) props.onApprove(); }}
          class="min-h-11 flex-row items-center justify-center gap-2 rounded-lg bg-primary px-4 hover:opacity-90 focus-visible:ring-2 disabled:opacity-50">
          <Icon name="check" class="text-primary-foreground" />
          <Text class="text-sm font-medium text-primary-foreground">{props.approveLabel}</Text>
        </Button>
      </View>
    </View>
  );
}

export interface PlanItem {
  id: string;
  title: string;
  done: boolean;
  skipped?: boolean;
}

export function PlanReview(props: {
  title: string;
  items: readonly PlanItem[];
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
            <Icon name={item().skipped ? "minus" : item().done ? "circle-check" : "circle"}
              class={item().done ? "text-success" : "text-muted-foreground"} />
            <If when={props.edit && !item().done} else={
              <Text class="flex-1 text-sm text-foreground">{item().title}</Text>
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
      <If when={props.actions}>{actions => <Actions actions={actions()} />}</If>
    </View>
  );
}
