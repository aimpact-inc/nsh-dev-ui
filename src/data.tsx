import { Icon } from "nsh-design/icons";
import { Text, fonts as devFonts } from "nsh-design/typography";
import { Canvas, signal, token, View } from "nsh";
import { colorToken } from "nsh-design/themes";
import { Button, NumberInput, Slider } from "nsh/base";
import { Actions, Switch, Chip, Row, type Action, type Option } from "./parts.tsx";
import { LineChart, type Series } from "./chart.tsx";
import { RangeTrack } from "./range.tsx";

/** A stat without `values` shows its value alone, without a trend line. */
export function StatCards(p: {
  stats: readonly (Omit<Series, "values"> & { values?: Series["values"]; value: string; delta?: string; trend?: "up" | "down" })[];
  periods?: readonly Action[]; period?: string; compare?: string;
}) {
  return (
    <View class="gap-3">
      <If when={p.periods || p.compare}>
        <View class="flex-row flex-wrap items-center gap-2">
          <Each of={p.periods ?? []} key={period => period.id}>
            {period => <Chip label={period().label} active={p.period === period().id} disabled={period().disabled}
              onPress={() => period().run()} />}
          </Each>
          <If when={p.compare}>{detail => <Text class="text-xs text-muted-foreground">{detail()}</Text>}</If>
        </View>
      </If>
      <View class="flex-row flex-wrap gap-3">
        <Each of={p.stats} key={s => s.id}>
          {s => <View class="min-w-40 flex-1 gap-2 rounded-xl border border-border p-4">
            <Row title={s().label} detail={s().detail} icon={s().icon} />
            <View class="flex-row flex-wrap items-center gap-2">
              <Text class="text-2xl font-semibold tabular-nums text-foreground">{s().value}</Text>
              <If when={s().delta}>{delta =>
                <View class="flex-row items-center gap-1">
                  <If when={s().trend}>
                    <Icon size={14} name={s().trend === "up" ? "arrow-up" : "arrow-down"}
                      class={s().trend === "up" ? "text-success" : "text-warning"} />
                  </If>
                  <Text class="text-xs font-medium tabular-nums text-muted-foreground">{delta()}</Text>
                </View>
              }</If>
            </View>
            <If when={s().values}>{values =>
              <LineChart compact height={48} series={[{...s(), values: values()}]} labels={values().map(String)} />
            }</If>
          </View>}
        </Each>
      </View>
    </View>
  );
}

export interface Factor extends Option {
  figure?: string; points?: number; maximum?: number; onTrack?: boolean;
}

export function HealthScore(p: {
  score: number; label: string; factors: readonly Factor[]; next?: Action;
  change?: string; weakestLabel?: string; verdict?: string;
}) {
  const selected = signal("");
  const score = () => Number.isFinite(p.score) ? Math.min(100, Math.max(0, p.score)) : 0;
  const ratio = (f: Factor) => (f.maximum ?? 0) > 0 ? (f.points ?? 0) / f.maximum! : 1;
  const weakest = () => p.factors.filter(f => f.onTrack === false).sort((a, b) => ratio(a) - ratio(b))[0];
  return (
    <View class="gap-3">
      <View class="flex-row items-center gap-4">
        <View class="size-20 items-center justify-center">
          <Canvas class="absolute inset-0" draw={(cx, size) => {
            const r = size.width / 2;
            const active = score() >= 70 ? colorToken("success", token("chart-2"))
              : score() >= 50 ? colorToken("warning", token("chart-3")) : token("destructive");
            cx.lineWidth = 7;
            for (const [fraction, color] of [[1, token("muted")], [score() / 100, active]] as const) {
              cx.beginPath();
              cx.strokeStyle = color;
              cx.arc(r, r, r - 5, -Math.PI / 2, (fraction * 2 - 0.5) * Math.PI);
              cx.stroke();
            }
          }} />
          <Text class="text-xl font-semibold text-foreground">{score()}</Text>
        </View>
        <View class="flex-1 gap-1">
          <If when={p.verdict}>{verdict => <Text class="text-lg font-semibold text-foreground">{verdict()}</Text>}</If>
          <Text class="text-sm text-foreground">{p.label}</Text>
          <If when={p.change}>{change => <Text class="text-xs text-muted-foreground">{change()}</Text>}</If>
        </View>
      </View>
      <Each of={p.factors} key={f => f.id}>
        {f => {
          const open = () => selected() === f().id;
          return (
            <View class="gap-1 border-t border-border pt-1">
              <Button class="min-h-11 flex-row flex-wrap items-center gap-2 rounded-lg px-1 hover:bg-muted focus-visible:ring-2"
                accessibilityLabel={f().label} expanded={open()} disabled={f().disabled} onPress={() => selected.set(open() ? "" : f().id)}>
                <If when={f().onTrack !== undefined}>
                  <Icon name={f().onTrack ? "circle-check" : "circle-alert"} class={f().onTrack ? "text-success" : "text-warning"} />
                </If>
                <Text class="min-w-24 flex-1 text-sm font-medium text-foreground">{f().label}</Text>
                <If when={p.weakestLabel && weakest()?.id === f().id}>
                  <Text class="rounded-full bg-muted px-2 py-1 text-xs text-muted-foreground">{p.weakestLabel}</Text>
                </If>
                <Text class="text-sm tabular-nums text-muted-foreground">{f().figure}</Text>
                <Icon name={open() ? "chevron-up" : "chevron-down"} class="text-muted-foreground" />
              </Button>
              <If when={open()}>
                <Row title={f().detail ?? f().label}
                  detail={f().points !== undefined && f().maximum !== undefined ? f().points + " / " + f().maximum : undefined} />
              </If>
            </View>
          );
        }}
      </Each>
      <If when={p.next}>{a => <Actions actions={[a()]} />}</If>
    </View>
  );
}

export function SetLimit(p: {
  label: string; limit: number; max: number; spent: number; forecast: number; step?: number;
  format: (value: number) => string; onChange: (value: number) => void;
  inputLabel?: string; warning?: string; forecastLabel?: string;
  pause?: { label: string; checked: boolean; onChange: (value: boolean) => void };
}) {
  const max = () => Number.isFinite(p.max) && p.max > 0 ? p.max : 1;
  const step = () => p.step && Number.isFinite(p.step) && p.step > 0 ? p.step : 1;
  const over = () => p.forecast > p.limit;
  function set(n: number | null) {
    if (n === null || !Number.isFinite(n) || max() !== p.max) return;
    const snapped = Number((Math.round(n / step()) * step()).toPrecision(12));
    p.onChange(Math.max(0, Math.min(p.max, snapped)));
  }
  return (
    <View class="gap-2">
      <Row title={p.label} detail={p.format(p.spent) + " / " + p.format(p.limit)}>
        <If when={p.inputLabel}>{label =>
          <NumberInput accessibilityLabel={label()} min={0} max={max()} step={step()} value={p.limit}
            disabled={max() !== p.max} onChange={e => set(e.value)} class="h-11 flex-row items-center rounded-lg border border-border"
            inputStyle={{fontFamily: devFonts.sans}} inputClass="w-16 text-center text-sm tabular-nums text-foreground"
            decrementButtonClass="size-10 items-center justify-center" incrementButtonClass="size-10 items-center justify-center"
            decrementButton={<Icon name="minus" class="text-foreground" />} incrementButton={<Icon name="plus" class="text-foreground" />} />
        }</If>
      </Row>
      <View class="h-11 justify-center">
        <RangeTrack start={0} end={Math.max(p.forecast, p.spent) / max()} stripedFrom={p.spent / max()}
          stripedTo={p.forecast / max()} warning={over()} />
        <Slider accessibilityLabel={p.label} min={0} max={max()} step={step()} value={p.limit} disabled={max() !== p.max}
          class="absolute inset-0 justify-center" trackClass="h-2 rounded-full" indicatorClass="rounded-full"
          thumbClass="size-5 rounded-full border-2 border-primary bg-card shadow-sm"
          onChange={e => { if (typeof e.value === "number") set(e.value); }} />
      </View>
      <Row title={[p.forecastLabel, p.format(p.forecast)].filter(Boolean).join(" ")} icon="chart-no-axes-combined"
        iconClass={over() ? "text-warning" : "text-muted-foreground"} />
      <If when={over() && p.warning}>
        <View class="rounded-lg bg-warning/10 px-3 py-1"><Row title={p.warning ?? ""} icon="triangle-alert" iconClass="text-warning" /></View>
      </If>
      <If when={p.pause}>{pause =>
        <Row title={pause().label}>
          <Switch size="lg" accessibilityLabel={pause().label} checked={pause().checked} onChange={pause().onChange} />
        </Row>
      }</If>
    </View>
  );
}
