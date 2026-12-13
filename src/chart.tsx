import { Canvas, colorScheme, computed, signal, token, View } from "nsh";
import { Button } from "nsh/base";
import { Text } from "nsh-design/typography";
import { Actions, IconButton, type Action, type Option } from "./parts.tsx";

export interface Series extends Option {
  values: readonly number[];
  color?: string;
  /** Index of the first projected point. */
  projectedFrom?: number;
}

function palette(index: number) {
  if (index === 0) return token("primary");
  const colors = colorScheme() === "dark"
    ? ["#b6a8ff", "#5cdec1", "#ffc776", "#ff93af"] : ["#5642cc", "#087c65", "#965205", "#bf3357"];
  return colors[index % colors.length]!;
}

// Use one domain for the tick labels and Canvas. Nonfinite samples break a line.
function extent(rows: readonly Series[], count: number, compact: boolean, project: boolean) {
  let min = Infinity, max = -Infinity;
  for (const s of rows) {
    const end = Math.min(count, s.values.length, project ? Infinity : s.projectedFrom ?? Infinity);
    for (let i = 0; i < end; i++) {
      const v = s.values[i]!;
      if (!Number.isFinite(v)) continue;
      min = Math.min(min, v);
      max = Math.max(max, v);
    }
  }
  if (max < min) return undefined;
  if (compact) return { min, max, step: 1 };
  const low = Math.min(0, min);
  const high = Math.max(0, max);
  const range = high - low || 1;
  const base = 10 ** Math.floor(Math.log10(range / 4));
  const step = ([1, 2, 2.5, 5, 10].find(n => n * base >= range / 4) ?? 10) * base;
  return { min: Math.floor(low / step) * step, max: Math.ceil((high || (min === 0 ? 1 : 0)) / step) * step, step };
}

export function LineChart(p: {
  series: readonly Series[]; labels: readonly string[]; format?: (value: number) => string;
  height?: number; compact?: boolean; controls?: readonly Action[];
  label?: string; projectionLabel?: string; emptyLabel?: string;
  navigate?: { previous: string; next: string };
  testID?: string;
}) {
  const hidden = signal<string[]>([]);
  const projected = signal(true);
  const project = () => !p.projectionLabel || projected();
  const cursor = signal<number | undefined>(undefined);
  const width = signal(1);
  const visible = computed(() => {
    const filtered = p.series.filter(s => !hidden().includes(s.id));
    return filtered.length ? filtered : p.series.slice(0, 1);
  });
  const color = (s: Series) => s.color ?? palette(p.series.findIndex(row => row.id === s.id));
  const domain = computed(() => extent(visible(), p.labels.length, !!p.compact, project()));
  const ticks = computed(() => {
    const d = domain();
    if (!d || p.compact) return [];
    const count = Math.round((d.max - d.min) / d.step);
    return Array.from({length: count + 1}, (_, i) => Number((d.max - i * d.step).toPrecision(10)));
  });
  const last = () => p.labels.length - 1;
  const index = () => Math.max(0, Math.min(cursor() ?? last(), last()));
  const point = (i: number, w: number) => last() > 0 ? 5 + i * (w - 10) / last() : w / 2;
  const move = (i: number) => cursor.set(Math.max(0, Math.min(last(), i)));
  const inspect = (x: number) => move(Math.round((x - 5) / Math.max(1, width() - 10) * last()));
  const format = (v: number) => p.format ? p.format(v) : String(v);
  const value = (s: Series) => {
    const v = s.values[index()];
    if (!project() && index() >= (s.projectedFrom ?? Infinity)) return "—";
    return v === undefined || !Number.isFinite(v) ? "—" : format(v);
  };
  const selected = (id: string) => visible().some(s => s.id === id);
  const grid = () => {
    const max = Math.max(2, Math.floor(width() / 68));
    const stride = Math.max(1, Math.ceil(last() / (max - 1)));
    const points: number[] = [];
    for (let i = 0; i < last() - stride * 0.6; i += stride) points.push(i);
    if (last() >= 0) points.push(last());
    return points;
  };
  const announcement = () => [p.label, p.labels[index()], ...visible().map(s => s.label + " " + value(s))].filter(Boolean).join(", ");
  return (
    <View class="gap-3">
      <If when={!p.compact}>
        <View class="flex-row flex-wrap items-center gap-2">
          <Text class="flex-1 text-sm font-semibold text-foreground">{p.label ?? p.labels[index()]}</Text>
          <If when={p.controls}>{controls => <Actions actions={controls()} />}</If>
        </View>
        <View class="flex-row flex-wrap items-center gap-3" accessibilityLiveRegion="polite">
          <If when={p.label}><Text class="text-sm text-muted-foreground">{p.labels[index()]}</Text></If>
          <Each of={visible()} key={s => s.id}>
            {s => <View class="flex-row items-center gap-1.5">
              <View class="size-2 rounded-full" style={{backgroundColor: color(s())}} />
              <Text class="text-sm text-muted-foreground">{s().label}</Text>
              <Text class="text-base font-semibold tabular-nums text-foreground">{value(s())}</Text>
            </View>}
          </Each>
          <If when={p.navigate}>{nav => <View class="ml-auto flex-row">
            <IconButton label={nav().previous} icon="chevron-left" disabled={index() === 0} onPress={() => move(index() - 1)} />
            <IconButton label={nav().next} icon="chevron-right" disabled={index() >= last()} onPress={() => move(index() + 1)} />
          </View>}</If>
        </View>
      </If>
      <If when={domain()} else={<Text class="text-sm text-muted-foreground">{p.emptyLabel ?? "—"}</Text>}>
        <View class="flex-row gap-3">
          <If when={!p.compact}>
            <View class="items-end justify-between" style={{height: p.height ?? 186}}>
              <Each of={ticks()}>{tick =>
                <Text class="text-xs tabular-nums text-muted-foreground">{format(tick())}</Text>
              }</Each>
            </View>
          </If>
          <View class="flex-1 gap-2">
            <Canvas accessible={!p.compact} accessibilityLabel={announcement()} testID={p.testID}
              style={{height: p.height ?? 186}} focusable={!p.compact}
              onLayout={e => width.set(Math.max(1, e.bounds.size.width))}
              onMouseMove={p.compact ? undefined : e => inspect(e.position.x)}
              onMouseLeave={() => cursor.set(undefined)} onPress={p.compact ? undefined : e => inspect(e.position.x)}
              captureKeys={p.compact ? "none" : ["ArrowLeft", "ArrowRight", "Home", "End"]}
              onKeyDown={e => {
                if (e.key === "ArrowLeft") move(index() - 1);
                if (e.key === "ArrowRight") move(index() + 1);
                if (e.key === "Home") move(0);
                if (e.key === "End") move(last());
              }}
              draw={(cx, size) => {
                const d = domain();
                if (!d) return;
                const dark = colorScheme() === "dark";
                const x = (i: number) => point(i, size.width);
                const y = (v: number) => d.min === d.max ? size.height / 2 : 8 + (d.max - v) / (d.max - d.min) * (size.height - 16);
                if (!p.compact) {
                  cx.strokeStyle = dark ? "#393d50" : "#e4e5ec";
                  cx.lineWidth = 1;
                  cx.setLineDash([3, 4]);
                  cx.beginPath();
                  for (const i of grid()) { cx.moveTo(x(i), 7); cx.lineTo(x(i), size.height - 7); }
                  cx.stroke();
                  cx.setLineDash([]);
                  cx.fillStyle = dark ? "#494d60" : "#d6d7e1";
                  cx.fillRect(0, y(0), size.width, 1);
                  cx.fillRect(x(index()), 4, 1, size.height - 8);
                }
                for (const s of visible()) {
                  const stop = Math.min(s.values.length, p.labels.length, project() ? Infinity : s.projectedFrom ?? Infinity);
                  cx.strokeStyle = color(s);
                  cx.fillStyle = color(s);
                  cx.lineWidth = 2;
                  cx.setLineDash([]);
                  cx.beginPath();
                  for (let i = 0; i < stop; i++) {
                    const v = s.values[i]!;
                    if (i === s.projectedFrom) {
                      cx.stroke();
                      cx.beginPath();
                      cx.setLineDash([5, 4]);
                      if (i > 0 && Number.isFinite(s.values[i - 1])) cx.moveTo(x(i - 1), y(s.values[i - 1]!));
                    }
                    if (!Number.isFinite(v)) continue;
                    if (!i || !Number.isFinite(s.values[i - 1])) cx.moveTo(x(i), y(v));
                    else cx.lineTo(x(i), y(v));
                  }
                  cx.stroke();
                  cx.setLineDash([]);
                  for (let i = 0; i < stop; i++) {
                    const v = s.values[i]!;
                    if (!Number.isFinite(v) || (i !== index() && (Number.isFinite(s.values[i - 1]) ||
                      i + 1 < stop && Number.isFinite(s.values[i + 1])))) continue;
                    cx.beginPath();
                    cx.arc(x(i), y(v), p.compact ? 2.6 : 4, 0, Math.PI * 2);
                    cx.fill();
                  }
                }
              }} />
            <If when={!p.compact}>
              <View class="h-5">
                <Each of={grid()}>{i =>
                  <Text class={"absolute text-xs text-muted-foreground line-clamp-1 " +
                    (i() === 0 ? "text-left" : i() === last() ? "text-right" : "text-center")}
                    style={{width: 62, left: Math.max(0, Math.min(width() - 62, point(i(), width()) - 31))}}>{p.labels[i()]}</Text>
                }</Each>
              </View>
            </If>
          </View>
        </View>
      </If>
      <If when={!p.compact}>
        <View class="flex-row flex-wrap gap-2">
          <Each of={p.series} key={s => s.id}>
            {s =>
              <Button accessibilityLabel={s().label} selected={selected(s().id)}
                class="min-h-10 flex-row items-center gap-2 rounded-lg px-2 hover:bg-muted focus-visible:ring-2"
                disabled={s().disabled || visible().length === 1 && selected(s().id)}
                onPress={() => hidden.set(selected(s().id) ? [...hidden(), s().id] : hidden().filter(id => id !== s().id))}>
                <View class="h-0.5 w-5 rounded-full" style={{backgroundColor: color(s()), opacity: selected(s().id) ? 1 : 0.3}} />
                <Text class={selected(s().id) ? "text-sm text-foreground" : "text-sm text-muted-foreground line-through"}>{s().label}</Text>
              </Button>
            }
          </Each>
          <If when={p.projectionLabel}>{label =>
            <Button accessibilityLabel={label()} selected={project()} onPress={() => projected.set(!projected())}
              class="min-h-10 flex-row items-center gap-2 rounded-lg px-2 hover:bg-muted focus-visible:ring-2">
              <View class="flex-row gap-1"><View class="h-0.5 w-2 bg-muted-foreground" /><View class="h-0.5 w-2 bg-muted-foreground" /></View>
              <Text class={project() ? "text-sm text-foreground" : "text-sm text-muted-foreground line-through"}>{label()}</Text>
            </Button>
          }</If>
        </View>
      </If>
    </View>
  );
}
