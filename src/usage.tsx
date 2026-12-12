import { Text } from "./typography.tsx";
import { View } from "nsh";
import { Actions, Meter, Row, type Action, type Option } from "./parts.tsx";
import { Progress } from "nsh/base";

interface BreakdownProps {
  rows?: readonly Option[];
  actions?: readonly Action[];
}

function Breakdown(props: BreakdownProps) {
  return (
    <View class="gap-1">
      <Each of={props.rows ?? []} key={row => row.id}>
        {row => <Row title={row().label} detail={row().detail} />}
      </Each>
      <If when={props.actions}>{actions => <Actions actions={actions()} />}</If>
    </View>
  );
}

export function ContextMeter(props: BreakdownProps & {
  label: string; used: number; limit: number; testID?: string;
}) {
  const valid = () => Number.isSafeInteger(props.used) && props.used >= 0
    && Number.isSafeInteger(props.limit) && props.limit > 0;
  const percent = () => valid() ? Math.min(100, props.used / props.limit * 100) : 0;
  return (
    <View class="gap-2">
      <View class="flex-row gap-2">
        <Text class="flex-1 text-sm text-muted-foreground">{props.label}</Text>
        <If when={valid()}>
          <Text testID={props.testID} class="text-sm tabular-nums text-foreground">{props.used} / {props.limit}</Text>
        </If>
      </View>
      <Progress accessibilityLabel={props.label} value={percent()} indeterminate={!valid()}
        trackClass="h-1.5 rounded-full bg-muted"
        indicatorClass={percent() >= 90 ? "h-full rounded-full bg-warning" : "h-full rounded-full bg-primary"} />
      <If when={props.rows || props.actions}><Breakdown rows={props.rows} actions={props.actions} /></If>
    </View>
  );
}

/** Amount and unit are host-formatted so currencies and precision stay with billing. */
export function RunCost(props: BreakdownProps & {
  label: string;
  amount: string;
  detail?: string;
  budget?: { used: number; limit: number; label: string };
}) {
  const percent = () => {
    const b = props.budget;
    if (!b || !Number.isFinite(b.limit) || !Number.isFinite(b.used) || b.limit <= 0) return undefined;
    return Math.min(100, Math.max(0, b.used / b.limit * 100));
  };
  return (
    <View class="gap-2">
      <View class="flex-row flex-wrap items-center gap-2">
        <Text class="text-sm text-muted-foreground">{props.label}</Text>
        <If when={props.detail}>{detail => <Text class="text-xs text-muted-foreground">{detail()}</Text>}</If>
        <Text class="ml-auto text-sm font-semibold tabular-nums text-foreground">{props.amount}</Text>
      </View>
      <If when={percent() !== undefined}>
        <Text class="text-xs text-muted-foreground">{props.budget?.label}</Text>
        <Meter label={props.budget?.label ?? props.label} value={percent() ?? 0} />
      </If>
      <If when={props.rows || props.actions}><Breakdown rows={props.rows} actions={props.actions} /></If>
    </View>
  );
}
