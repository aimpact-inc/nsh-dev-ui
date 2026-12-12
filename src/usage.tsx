import { Text, View } from "nsh";
import { Progress } from "nsh/base";

export function ContextMeter(props: { label: string; used: number; limit: number; testID?: string }) {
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
    </View>
  );
}

/** Amount and unit are host-formatted so currencies and precision stay with billing. */
export function RunCost(props: { label: string; amount: string; detail?: string }) {
  return (
    <View class="flex-row flex-wrap items-center gap-2">
      <Text class="text-sm text-muted-foreground">{props.label}</Text>
      <If when={props.detail}>{detail => <Text class="text-xs text-muted-foreground">{detail()}</Text>}</If>
      <Text class="ml-auto text-sm font-semibold tabular-nums text-foreground">{props.amount}</Text>
    </View>
  );
}
