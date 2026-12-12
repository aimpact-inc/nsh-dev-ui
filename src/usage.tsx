import { signal, View } from "nsh";
import { Button, Progress, Switch } from "nsh/base";
import { StatusPill, type Status } from "./activity.tsx";
import { Actions, Row, type Action, type Option } from "./parts.tsx";
import { Text } from "./typography.tsx";

interface BreakdownProps {
  rows?: readonly Option[];
  actions?: readonly Action[];
}

function Breakdown(props: BreakdownProps) {
  return (
    <View class="gap-1">
      <Each of={props.rows ?? []} key={row => row.id}>
        {row => <Row title={row().label} detail={row().detail} icon={row().icon} />}
      </Each>
      <If when={props.actions}>{actions => <Actions actions={actions()} />}</If>
    </View>
  );
}

export interface ContextPart {
  id: string;
  label: string;
  tokens: number;
  items?: readonly string[];
  color?: string;
}

const fills = ["bg-primary", "bg-violet-500", "bg-teal-500", "bg-muted-foreground"];
const count = (n: number) => Number.isSafeInteger(n) && n >= 0;

export type ContextMeterProps = BreakdownProps & {
  label: string;
  limit: number;
  warning?: string;
  testID?: string;
} & ({ parts: readonly ContextPart[]; used?: never } | { used: number; parts?: never });

export function ContextMeter(props: ContextMeterProps) {
  const hover = signal("");
  const expanded = signal("");
  const used = () => props.used ?? props.parts!.reduce((n, part) => n + part.tokens, 0);
  const valid = () => count(used()) && count(props.limit) && props.limit > 0
    && (props.parts ?? []).every(part => count(part.tokens));
  const percent = () => valid() ? Math.min(100, used() / props.limit * 100) : 0;
  const highlight = () => hover() || expanded();
  return (
    <View class="gap-2">
      <View class="flex-row gap-2">
        <Text class="flex-1 text-sm text-muted-foreground">{props.label}</Text>
        <If when={valid()}>
          <Text testID={props.testID} class="text-sm tabular-nums text-foreground">{used()} / {props.limit}</Text>
        </If>
      </View>
      <If when={valid() && props.parts?.length} else={
        <Progress accessibilityLabel={props.label} value={percent()} indeterminate={!valid()}
          trackClass="h-2 rounded-full bg-muted"
          indicatorClass={percent() >= 90 ? "h-full rounded-full bg-warning" : "h-full rounded-full bg-primary"} />
      }>
        <View role="progressbar" accessible accessibilityLabel={props.label}
          accessibilityValue={{min: 0, max: props.limit, now: Math.min(props.limit, used())}}
          class="h-2 flex-row overflow-hidden rounded-full bg-muted">
          <Each of={props.parts ?? []} key={part => part.id}>
            {(part, index) => <View class={fills[index() % fills.length]} style={{
              width: `${part().tokens / Math.max(used(), props.limit) * 100}%`, backgroundColor: part().color,
              opacity: highlight() && highlight() !== part().id ? 0.35 : 1,
            }} />}
          </Each>
        </View>
        <Each of={props.parts ?? []} key={part => part.id}>
          {(part, index) =>
            <View onMouseEnter={() => hover.set(part().id)} onMouseLeave={() => hover.set("")}>
              <Button accessibilityLabel={part().label} disabled={!part().items?.length}
                expanded={expanded() === part().id}
                class="min-h-9 flex-row items-center gap-2 rounded-md px-1 hover:bg-muted focus-visible:ring-2"
                onPress={() => expanded.set(expanded() === part().id ? "" : part().id)}>
                <View class={"size-2 rounded-full " + fills[index() % fills.length]} style={{backgroundColor: part().color}} />
                <Text class="flex-1 text-sm text-foreground">{part().label}</Text>
                <Text class="text-sm tabular-nums text-muted-foreground">{part().tokens}</Text>
              </Button>
              <If when={part().items?.length && highlight() === part().id}>
                <Text class="pl-5 text-xs text-muted-foreground">{part().items?.join(" · ")}</Text>
              </If>
            </View>
          }
        </Each>
      </If>
      <If when={props.warning}>{warning => <Row title={warning()} icon="triangle-alert" iconClass="text-warning" />}</If>
      <If when={props.rows || props.actions}><Breakdown rows={props.rows} actions={props.actions} /></If>
    </View>
  );
}

/** Amount, unit and cap enforcement belong to the host's billing model. */
export function RunCost(props: BreakdownProps & {
  label: string; amount: string; detail?: string;
  budget?: { used: number; limit: number; label: string };
  cap?: { percent: number; enabled: boolean; label: string; onChange: (enabled: boolean) => void };
  status?: Status;
}) {
  const percent = () => {
    const b = props.budget;
    if (!b || !Number.isFinite(b.limit) || !Number.isFinite(b.used) || b.limit <= 0) return undefined;
    return Math.min(100, Math.max(0, b.used / b.limit * 100));
  };
  const marker = () => Math.min(100, Math.max(0, props.cap?.percent ?? 90));
  return (
    <View class="gap-2">
      <View class="flex-row flex-wrap items-center gap-2">
        <Text class="text-sm text-muted-foreground">{props.label}</Text>
        <If when={props.status}>{s => <StatusPill state={s().state} label={s().label} icon={s().icon} meta={s().meta} />}</If>
        <If when={props.detail}>{detail => <Text class="text-xs text-muted-foreground">{detail()}</Text>}</If>
        <Text class="ml-auto text-base font-semibold tabular-nums text-foreground">{props.amount}</Text>
      </View>
      <If when={percent() !== undefined}>
        <Text class="text-xs text-muted-foreground">{props.budget?.label}</Text>
        <View class="justify-center py-2">
          <Progress accessibilityLabel={props.budget?.label ?? props.label} value={percent() ?? 0}
            trackClass="h-2 rounded-full bg-muted"
            indicatorClass={"h-full rounded-full " + (percent() === 100 ? "bg-destructive" : props.status?.state === "paused" ? "bg-warning" : "bg-primary")} />
          <If when={props.cap && Number.isFinite(marker())}>
            <View class="absolute h-4 w-0.5 rounded-full bg-foreground"
              style={{left: `${marker()}%`, opacity: props.cap?.enabled ? 1 : 0.25}} />
          </If>
        </View>
        <If when={props.cap}>{cap =>
          <Row title={cap().label}>
            <Switch accessibilityLabel={cap().label} checked={cap().enabled}
              trackClass={cap().enabled ? "h-6 w-11 rounded-full bg-primary p-1" : "h-6 w-11 rounded-full bg-muted-foreground p-1"}
              thumbClass="size-4 rounded-full bg-white" onChange={e => cap().onChange(e.checked)} />
          </Row>
        }</If>
      </If>
      <If when={props.rows || props.actions}><Breakdown rows={props.rows} actions={props.actions} /></If>
    </View>
  );
}
