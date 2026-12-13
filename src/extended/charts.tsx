import { Canvas, colorScheme, computed, signal, token, View } from "nsh";
import { Button } from "nsh/base";
import { Text } from "nsh-design/typography";
import { Actions, Chip, IconButton, Meter, Row, type Action, type Option } from "../parts.tsx";
import { LineChart } from "../chart.tsx";
import { HealthScore } from "../data.tsx";

const tau = 2 * Math.PI;
const origin = -Math.PI / 2;
const real = (n?: number): n is number => typeof n === "number" && Number.isFinite(n);
const positive = (n?: number) => real(n) && n > 0 ? n : 0;
const clamp = (n: number, max: number) => Math.max(0, Math.min(n, max));
const show = (n: number | undefined, format?: (v: number) => string) => real(n) ? (format?.(n) ?? String(n)) : "—";
const pct = (value: number, total: number) => positive(total) && real(value) ? Math.round(value / total * 100) + "%" : "—";
const palette = (i: number) => {
  const colors = colorScheme() === "dark" ? ["#5cdec1", "#ffc776", "#ff93af", "#8ec2ff"] : ["#087c65", "#965205", "#bf3357", "#2563b8"];
  return i === 0 ? token("primary") : colors[(i - 1) % colors.length]!;
};
export interface ChartKey extends Option { color?: string }
export interface ChartNav { previous: string; next: string }
function Nav(p: { labels: ChartNav; index: number; length: number; move: (i: number) => void }) {
  return (
    <View class="flex-row">
      <IconButton label={p.labels.previous} icon="chevron-left" disabled={p.index <= 0} onPress={() => p.move(p.index - 1)} />
      <IconButton label={p.labels.next} icon="chevron-right" disabled={p.index >= p.length - 1} onPress={() => p.move(p.index + 1)} />
    </View>
  );
}
function Legend(p: { label: string; detail?: string; color: string; value: string; selected?: boolean; pick?: () => void }) {
  return (
    <Button disabled={!p.pick} selected={p.selected} onPress={p.pick}
      class="min-h-10 flex-row items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted selected:bg-muted focus-visible:ring-2"
      accessibilityLabel={[p.label, p.value, p.detail].filter(Boolean).join(", ")}>
      <View class="size-2.5 rounded-full" style={{backgroundColor: p.color}} />
      <View class="flex-1 gap-1">
        <Text class="text-sm text-foreground">{p.label}</Text>
        <If when={p.detail}><Text class="text-xs text-muted-foreground">{p.detail}</Text></If>
      </View>
      <Text class="text-sm font-semibold tabular-nums text-foreground">{p.value}</Text>
    </Button>
  );
}

export interface BarGroup extends Option { values: readonly number[] }
/** Stacks positive and negative values on their respective sides of zero. */
export function barExtent(bars: readonly BarGroup[], count: number, stacked: boolean) {
  let low = 0, high = 0;
  for (const bar of bars) {
    let a = 0, b = 0;
    for (const n of bar.values.slice(0, count)) {
      if (!real(n)) continue;
      if (stacked) { if (n < 0) a += n; else b += n; }
      else { a = Math.min(a, n); b = Math.max(b, n); }
    }
    low = Math.min(a, low);
    high = Math.max(b, high);
  }
  return {low, high: high === low ? 1 : high};
}

export function BarChart(p: {
  title: string; bars: readonly BarGroup[]; series: readonly ChartKey[]; stacked?: boolean;
  format?: (v: number) => string; nav: ChartNav; actions?: readonly Action[];
}) {
  const i = signal(0);
  const width = signal(1);
  const index = () => clamp(i(), p.bars.length - 1);
  const current = () => p.bars[index()];
  const select = (x: number) => i.set(clamp(Math.floor(x / width() * p.bars.length), p.bars.length - 1));
  const domain = computed(() => barExtent(p.bars, p.series.length, !!p.stacked));
  return (
    <View class="gap-2">
      <Row title={p.title}><If when={p.actions}>{actions => <Actions actions={actions()} />}</If></Row>
      <If when={current() && p.series.length} else={<Text class="text-muted-foreground">—</Text>}>
        <Row title={current()?.label ?? ""}><Nav labels={p.nav} index={index()} length={p.bars.length} move={i.set} /></Row>
        <View class="flex-row gap-2">
          <View class="justify-between">
            <Text class="text-xs tabular-nums text-muted-foreground">{show(domain().high, p.format)}</Text>
            <Text class="text-xs tabular-nums text-muted-foreground">{show(domain().low, p.format)}</Text>
          </View>
          <View class="flex-1 gap-2">
            <Canvas class="h-44" accessibilityLabel={p.title} onLayout={e => width.set(e.bounds.size.width || 1)}
              onPress={e => select(e.position.x)} onMouseMove={e => select(e.position.x)}
              draw={(c, size) => {
                const {low, high} = domain();
                const y = (n: number) => 4 + (high - n) / (high - low) * (size.height - 8);
                const step = size.width / p.bars.length;
                const span = step * 0.7 / (p.stacked ? 1 : p.series.length);
                c.fillStyle = token("muted");
                c.fillRect(index() * step, 0, step, size.height);
                c.fillStyle = token("muted-foreground");
                c.fillRect(0, y(0), size.width, 1);
                p.bars.forEach((b, row) => {
                  let pos = 0, neg = 0;
                  p.series.forEach((s, j) => {
                    const n = b.values[j];
                    if (!real(n)) return;
                    const a = p.stacked ? n > 0 ? pos : neg : 0;
                    const f = a + n;
                    if (n > 0) pos = f; else neg = f;
                    c.fillStyle = s.color ?? palette(j);
                    c.fillRect(row * step + step * 0.15 + (p.stacked ? 0 : j * span),
                      y(Math.max(a, f)), span * 0.94, Math.abs(y(f) - y(a)));
                  });
                });
              }} />
            <View class="flex-row">
              <Each of={p.bars} key={b => b.id}>
                {(bar, j) => <Text class="flex-1 text-center text-xs text-muted-foreground line-clamp-1">
                  {j() % Math.max(1, Math.ceil(p.bars.length * 48 / width())) === 0 ? bar().label : ""}
                </Text>}
              </Each>
            </View>
          </View>
        </View>
        <View accessibilityLiveRegion="polite">
          <Each of={p.series} key={s => s.id}>{(s, j) =>
            <Legend label={s().label} color={s().color ?? palette(j())} value={show(current()?.values[j()], p.format)} />}</Each>
        </View>
      </If>
    </View>
  );
}

export interface Segment extends ChartKey { value: number }
export function DonutChart(p: {
  title: string; segments: readonly Segment[]; max?: number; format?: (value: number) => string;
  selected?: string; onSelect?: (id?: string) => void;
}) {
  const total = () => p.segments.reduce((s, t) => s + positive(t.value), 0);
  const max = () => Math.max(positive(p.max), total());
  const active = signal<string | undefined>(undefined);
  const chosen = () => p.onSelect ? p.selected : active();
  const selected = () => p.segments.find(s => s.id === chosen());
  function select(id: string) {
    const next = chosen() === id ? undefined : id;
    if (p.onSelect) p.onSelect(next); else active.set(next);
  }
  function pick(x: number, y: number) {
    if (Math.hypot(x, y) < 54 || Math.hypot(x, y) > 82) return;
    let v = ((Math.atan2(y, x) - origin + tau) % tau) / tau * max();
    for (const row of p.segments) {
      v -= positive(row.value);
      if (v < 0) { select(row.id); return; }
    }
  }
  return (
    <View class="flex-row flex-wrap items-center justify-center gap-4">
      <View class="size-44 items-center justify-center">
        <Canvas class="absolute inset-0" accessibilityLabel={p.title}
          onPress={e => pick(e.position.x - 88, e.position.y - 88)}
          draw={c => {
            let start = origin;
            c.beginPath(); c.arc(88, 88, 68, 0, tau);
            c.lineWidth = 20; c.strokeStyle = token("muted"); c.stroke();
            if (!max()) return;
            p.segments.forEach((row, i) => {
              const span = positive(row.value) / max() * tau;
              if (!span) return;
              const gap = span === tau ? 0 : Math.min(0.015, span / 5);
              c.strokeStyle = row.color ?? palette(i);
              c.lineWidth = chosen() === row.id ? 26 : 20;
              c.beginPath(); c.arc(88, 88, 68, start + gap, start + span - gap); c.stroke();
              start += span;
            });
          }} />
        <View class="w-24 items-center gap-1" style={{pointerEvents: "none"}}>
          <Text class="text-xl font-semibold tabular-nums text-foreground line-clamp-1">{show(selected()?.value ?? total(), p.format)}</Text>
          <Text class="text-center text-xs text-muted-foreground line-clamp-2">{selected()?.label ?? p.title}</Text>
        </View>
      </View>
      <View class="min-w-48 flex-1">
        <Each of={p.segments} key={s => s.id}>{(s, i) =>
          <Legend label={s().label} detail={pct(s().value, max())} color={s().color ?? palette(i())}
            value={show(s().value, p.format)} selected={s().id === chosen()} pick={() => select(s().id)} />}</Each>
      </View>
    </View>
  );
}

export function RadarChart(p: {
  title: string; axes: readonly (Segment & { baseline?: number })[]; max: number;
  labels: { current: string; baseline: string }; weakBelow?: number;
}) {
  const highlight = signal(-1);
  const point = (i: number, value: number) => {
    const a = origin + tau * i / p.axes.length;
    const r = 78 * (positive(p.max) > 0 ? clamp(value / p.max, 1) : 0);
    return {x: 104 + r * Math.cos(a), y: 104 + r * Math.sin(a)};
  };
  return (
    <View class="gap-3">
      <Row title={p.title} detail={[p.labels.current, p.labels.baseline].join(" / ")} />
      <View class="flex-row flex-wrap items-center justify-center gap-3">
        <If when={p.axes.length >= 3 && positive(p.max)}>
          <View class="size-52">
            <Canvas class="absolute inset-0" accessibilityLabel={p.title} draw={c => {
              const line = (data: (number | undefined)[], stroke: string, dots = false) => {
                c.strokeStyle = stroke;
                c.beginPath();
                data.forEach((v, i) => {
                  const next = (i + 1) % data.length;
                  const b = data[next];
                  if (!real(v) || !real(b)) return;
                  const a = point(i, v), q = point(next, b);
                  c.moveTo(a.x, a.y); c.lineTo(q.x, q.y);
                });
                c.stroke();
                if (dots) data.forEach((v, i) => {
                  if (!real(v)) return;
                  const q = point(i, v);
                  c.fillStyle = stroke; c.beginPath(); c.arc(q.x, q.y, i === highlight() ? 6 : 3, 0, tau); c.fill();
                });
              };
              c.lineWidth = 1;
              for (let j = 1; j <= 4; j++) line(p.axes.map(() => p.max * j / 4), token("border"));
              p.axes.forEach((_, i) => {
                const q = point(i, p.max);
                c.strokeStyle = token("border"); c.beginPath(); c.moveTo(104,104); c.lineTo(q.x,q.y); c.stroke();
              });
              c.lineWidth = 2; c.setLineDash([4, 4]);
              line(p.axes.map(a => a.baseline), token("muted-foreground"));
              c.setLineDash([]); line(p.axes.map(a => a.value), token("primary"), true);
            }} />
            <Each of={p.axes} key={row => row.id}>
              {(_, i) => {
                const angle = () => origin + tau * i() / p.axes.length;
                return (
                  <Text class="absolute size-5 text-center text-xs font-medium text-muted-foreground"
                    style={{left: 94 + Math.cos(angle()) * 94, top: 94 + Math.sin(angle()) * 94}}>{i() + 1}</Text>
                );
              }}
            </Each>
          </View>
        </If>
        <View class="min-w-48 flex-1">
          <Each of={p.axes} key={row => row.id}>{(axis, i) =>
            <Legend label={(i() + 1) + "  " + axis().label} value={show(axis().value) + " / " + show(axis().baseline)}
              color={axis().value < (p.weakBelow ?? 0) ? token("warning") : token("primary")} selected={highlight() === i()}
              pick={() => highlight.set(i() === highlight() ? -1 : i())} />}</Each>
        </View>
      </View>
    </View>
  );
}

export function RadialGoals(p: { title: string; goals: readonly (Segment & { target: number; unit?: string })[]; actions?: readonly Action[] }) {
  return (
    <View class="gap-3">
      <Row title={p.title}><If when={p.actions}>{actions => <Actions actions={actions()} />}</If></Row>
      <Each of={p.goals} key={g => g.id}>{(g, i) =>
        <View class="flex-row items-center gap-3">
          <Canvas class="size-14" draw={c => {
            c.lineWidth = 6; c.lineCap = "round"; c.strokeStyle = token("muted");
            c.beginPath(); c.arc(28, 28, 23, 0, tau); c.stroke();
            if (!positive(g().target) || !positive(g().value)) return;
            c.strokeStyle = g().color ?? palette(i());
            c.beginPath(); c.arc(28, 28, 23, origin, origin + tau * clamp(g().value / g().target, 1)); c.stroke();
          }} />
          <View class="flex-1 gap-1">
            <Text class="text-sm font-medium text-foreground">{g().label}</Text>
            <Text class="text-xs text-muted-foreground">{[show(g().value), "/", show(g().target), g().unit].filter(Boolean).join(" ")}</Text>
          </View>
          <Text class="text-base font-semibold tabular-nums text-foreground">{pct(g().value, g().target)}</Text>
        </View>}
      </Each>
    </View>
  );
}

export interface FunnelView extends Option { values: readonly number[]; insight?: string }
export function FunnelChart(p: {
  title: string; stages: readonly string[]; views: readonly FunnelView[]; format?: (n: number) => string;
  shareLabel: string; startLabel: string;
}) {
  const id = signal("");
  const view = () => p.views.find(v => v.id === id()) ?? p.views[0];
  const max = () => (view()?.values ?? []).reduce((a, b) => Math.max(a, positive(b)), 0);
  return (
    <View class="gap-3">
      <Row title={p.title} detail={view()?.insight} />
      <View class="flex-row flex-wrap gap-2">
        <Each of={p.views} key={v => v.id}>{v =>
          <Chip label={v().label} active={v().id === view()?.id} onPress={() => id.set(v().id)} />}</Each>
      </View>
      <Each of={p.stages}>
        {(stage, i) => {
          const value = () => view()?.values[i()] ?? NaN;
          return (
            <View class="gap-2">
              <Row title={stage()} detail={i() ? p.shareLabel + " " + pct(value(), view()?.values[i() - 1] ?? 0) : p.startLabel}>
                <Text class="text-sm font-medium tabular-nums text-foreground">{show(value(), p.format)}</Text>
              </Row>
              <View class="h-3 items-center overflow-hidden rounded-full bg-muted">
                <View class="h-full rounded-full bg-primary" style={{width: max() ? `${100 * positive(value()) / max()}%` : "0%"}} />
              </View>
            </View>
          );
        }}
      </Each>
    </View>
  );
}

export interface ScatterPoint { id: string; series: string; x: number; y: number; size?: number }
export function scatterBounds(points: readonly ScatterPoint[], key: "x" | "y") {
  let a = Infinity, b = -Infinity;
  for (const p of points) {
    if (!real(p.x) || !real(p.y)) continue;
    a = Math.min(a, p[key]); b = Math.max(b, p[key]);
  }
  if (a === Infinity) return [0, 1] as const;
  const pad = a === b ? Math.max(Math.abs(a) / 10, 1) : (b - a) * 0.05;
  return [a - pad, b + pad] as const;
}
export function ScatterChart(p: {
  title: string; points: readonly ScatterPoint[]; series: readonly ChartKey[]; xTitle: string; yTitle: string;
  nav: ChartNav; formatX?: (x: number) => string; formatY?: (y: number) => string;
  onSelect?: (sample: ScatterPoint) => void; ask?: {label: string; run: (point: ScatterPoint) => void};
}) {
  const filter = signal("");
  const id = signal("");
  const width = signal(1);
  const rows = computed(() => p.points.filter(q => real(q.x) && real(q.y) && (!filter() || q.series === filter())));
  const index = () => Math.max(0, rows().findIndex(r => r.id === id()));
  const current = () => rows()[index()];
  const xs = computed(() => scatterBounds(p.points, "x"));
  const ys = computed(() => scatterBounds(p.points, "y"));
  const formatX = (v: number) => show(+v.toFixed(2), p.formatX);
  const formatY = (v: number) => show(+v.toFixed(2), p.formatY);
  const height = 196;
  const x = (n: number, w: number) => 12 + (n - xs()[0]) / (xs()[1] - xs()[0]) * (w - 24);
  const y = (n: number) => 12 + (ys()[1] - n) / (ys()[1] - ys()[0]) * (height - 24);
  function move(i: number) {
    const q = rows()[i];
    if (!q) return;
    id.set(q.id);
    p.onSelect?.(q);
  }
  function inspect(sx: number, sy: number) {
    let closest = -1, dist = 24;
    rows().forEach((q, i) => {
      const d = Math.hypot(x(q.x, width()) - sx, y(q.y) - sy);
      if (d < dist) { closest = i; dist = d; }
    });
    if (closest >= 0) move(closest);
  }
  return (
    <View class="gap-3">
      <Row title={p.title} detail={p.yTitle}><Nav labels={p.nav} index={index()} length={rows().length} move={move} /></Row>
      <View class="flex-row gap-2">
        <View class="justify-between py-1">
          <Text class="text-xs text-muted-foreground">{formatY(ys()[1])}</Text>
          <Text class="text-xs text-muted-foreground">{formatY(ys()[0])}</Text>
        </View>
        <Canvas class="flex-1 rounded-lg bg-muted" style={{height}} accessibilityLabel={p.title}
          onLayout={e => width.set(e.bounds.size.width)} onPress={e => inspect(e.position.x, e.position.y)}
          draw={(c, size) => {
            c.strokeStyle = token("border"); c.lineWidth = 1; c.setLineDash([4, 4]);
            c.beginPath(); c.moveTo(0, height / 2); c.lineTo(size.width, height / 2);
            c.moveTo(size.width / 2, 0); c.lineTo(size.width / 2, height); c.stroke(); c.setLineDash([]);
            rows().forEach(q => {
              const j = p.series.findIndex(s => s.id === q.series);
              const r = Math.min(9, 3 + Math.sqrt(positive(q.size)));
              const a = x(q.x, size.width), b = y(q.y);
              c.fillStyle = p.series[j]?.color ?? palette(Math.max(j, 0));
              c.beginPath(); c.arc(a, b, r, 0, tau); c.fill();
              if (current()?.id === q.id) {
                c.strokeStyle = token("foreground"); c.lineWidth = 1.5;
                c.beginPath(); c.arc(a, b, r + 3, 0, tau); c.stroke();
              }
            });
          }} />
      </View>
      <View class="flex-row justify-between">
        <Text class="text-xs text-muted-foreground">{formatX(xs()[0])}</Text>
        <Text class="text-xs text-muted-foreground">{p.xTitle}</Text>
        <Text class="text-xs text-muted-foreground">{formatX(xs()[1])}</Text>
      </View>
      <View class="flex-row flex-wrap gap-2">
        <Each of={p.series} key={s => s.id}>{(s, i) =>
          <Button selected={filter() === s().id} class="h-10 flex-row items-center gap-2 rounded-lg px-3 hover:bg-muted selected:bg-muted focus-visible:ring-2"
            onPress={() => filter.set(filter() === s().id ? "" : s().id)}>
            <View class="size-2.5 rounded-full" style={{backgroundColor: s().color ?? palette(i())}} />
            <Text class="text-sm text-foreground">{s().label}</Text>
          </Button>}
        </Each>
      </View>
      <If when={current()} else={<Text class="text-sm text-muted-foreground">—</Text>}>{q =>
        <Row title={q().id} detail={[p.series.find(s => s.id === q().series)?.label ?? q().series,
          p.xTitle + " " + formatX(q().x), p.yTitle + " " + formatY(q().y)].join(" · ")}>
          <If when={p.ask}>{ask => <Chip label={ask().label} icon="message-circle" onPress={() => ask().run(q())} />}</If>
        </Row>}
      </If>
    </View>
  );
}

export interface HeatSeries extends Option { values: readonly number[]; max?: number; unit?: string }
/** Values run down each column, one entry per day. Labels are the exact dates. */
export function ActivityHeatmap(p: {
  title: string; labels: readonly string[]; series: readonly HeatSeries[]; nav: ChartNav;
}) {
  const id = signal("");
  const series = () => p.series.find(s => s.id === id()) ?? p.series[0];
  const cursor = signal<number | undefined>(undefined);
  const index = () => clamp(cursor() ?? p.labels.length - 1, p.labels.length - 1);
  const max = computed(() => positive(series()?.max) || series()?.values.reduce((a, b) => Math.max(a, positive(b)), 1) || 1);
  const width = signal(1);
  const columns = () => Math.max(1, Math.ceil(p.labels.length / 7));
  function inspect(x: number, y: number) {
    const col = clamp(Math.floor(x / width() * columns()), columns() - 1);
    const i = col * 7 + clamp(Math.floor(y / 19), 6);
    if (i < p.labels.length) cursor.set(i);
  }
  return (
    <View class="gap-3">
      <Row title={p.title} detail={series()?.detail} />
      <View class="flex-row flex-wrap gap-2">
        <Each of={p.series} key={s => s.id}>{s =>
          <Chip label={s().label} active={s().id === series()?.id} onPress={() => id.set(s().id)} />}</Each>
      </View>
      <If when={series() && p.labels.length}>
        <Canvas style={{height: 133}} onLayout={e => width.set(e.bounds.size.width || 1)}
          onPress={e => inspect(e.position.x, e.position.y)} onMouseMove={e => inspect(e.position.x, e.position.y)}
          accessibilityLabel={p.title} draw={(c, bounds) => {
            const pitch = bounds.width / columns(), w = Math.max(1, pitch - 3);
            p.labels.forEach((_, i) => {
              const x = Math.floor(i / 7) * pitch + 1.5, y = i % 7 * 19 + 1.5;
              const n = series()?.values[i];
              c.fillStyle = token("muted");
              c.fillRect(x, y, w, 16);
              if (real(n)) {
                c.globalAlpha = n > 0 ? 0.2 + 0.8 * clamp(n / max(), 1) : 0;
                c.fillStyle = token("primary"); c.fillRect(x, y, w, 16); c.globalAlpha = 1;
              } else {
                c.strokeStyle = token("border"); c.lineWidth = 1;
                c.beginPath(); c.moveTo(x, y + 16); c.lineTo(x + w, y); c.stroke();
              }
              if (i === index()) {
                c.strokeStyle = token("foreground"); c.lineWidth = 2; c.strokeRect(x, y, w, 16);
              }
            });
          }} />
        <Row title={p.labels[index()] ?? ""} detail={[show(series()?.values[index()]), series()?.unit].filter(Boolean).join(" ")}>
          <Nav labels={p.nav} index={index()} length={p.labels.length} move={cursor.set} />
        </Row>
      </If>
    </View>
  );
}

export interface InsightRange extends Option {
  points: readonly number[]; labels: readonly string[]; value: string; change: string; insight: string;
}
export function MetricInsight(p: {
  title: string; ranges: readonly InsightRange[]; explain: string; drivers?: readonly Segment[]; nav: ChartNav;
}) {
  const id = signal("");
  const open = signal(false);
  const range = () => p.ranges.find(r => r.id === id()) ?? p.ranges[0];
  return (
    <View class="gap-2">
      <Row title={p.title}>
        <View class="flex-row flex-wrap gap-2">
          <Each of={p.ranges} key={r => r.id}>{r =>
            <Chip quiet label={r().label} active={r().id === range()?.id} onPress={() => id.set(r().id)} />}</Each>
        </View>
      </Row>
      <If when={range()}>{r =>
        <View class="gap-3">
          <View class="flex-row items-center gap-3">
            <Text class="text-2xl font-semibold tabular-nums text-foreground">{r().value}</Text>
            <Text class="text-sm text-muted-foreground">{r().change}</Text>
          </View>
          <LineChart label={p.title} navigate={p.nav} labels={r().labels}
            series={[{id: r().id, label: p.title, values: r().points}]} height={120} />
          <View class="self-start">
            <Chip label={p.explain} expanded={open()} icon={open() ? "chevron-up" : "sparkles"} onPress={() => open.set(!open())} />
          </View>
          <If when={open()}>
            <Text class="text-sm leading-5 text-foreground">{r().insight}</Text>
            <Each of={p.drivers ?? []} key={d => d.id}>{(d, i) =>
              <Legend label={d().label} value={pct(d().value, 100)} color={d().color ?? palette(i())} />}</Each>
          </If>
        </View>}
      </If>
    </View>
  );
}

export interface PageViews extends Option { path: string; views: number; change: number }
export function TopPages(p: {
  title: string; pages: readonly PageViews[]; labels: {views: string; change: string};
  onOpen?: (page: PageViews) => void;
}) {
  const order = signal<"views" | "change">("views");
  const sorted = computed(() => [...p.pages].sort((a, b) => {
    const av = a[order()], bv = b[order()];
    if (!real(av)) return real(bv) ? 1 : 0;
    return !real(bv) ? -1 : bv - av;
  }));
  const max = computed(() => p.pages.reduce((m, page) => Math.max(m, positive(page.views)), 1));
  return (
    <View class="gap-2">
      <Row title={p.title}>
        <View class="flex-row gap-1">
          <Chip label={p.labels.views} active={order() === "views"} onPress={() => order.set("views")} />
          <Chip label={p.labels.change} active={order() === "change"} onPress={() => order.set("change")} />
        </View>
      </Row>
      <Each of={sorted()} key={page => page.id}>
        {(page, i) => <Button disabled={!p.onOpen} accessibilityLabel={page().label} onPress={() => p.onOpen?.(page())}
          class="gap-2 rounded-lg px-1 py-2 hover:bg-muted focus-visible:ring-2">
          <View class="flex-row items-center gap-3">
            <Text class="text-xs tabular-nums text-muted-foreground">{i() + 1}</Text>
            <View class="flex-1 gap-0.5">
              <Text class="text-sm font-medium text-foreground">{page().label}</Text>
              <Text class="font-mono text-xs text-muted-foreground line-clamp-1">{page().path}</Text>
            </View>
            <Text class="text-sm font-semibold tabular-nums text-foreground">{show(page().views)}</Text>
            <Text class="text-sm tabular-nums text-muted-foreground">{show(page().change, n => (n > 0 ? "+" : "") + n + "%")}</Text>
          </View>
          <Meter label={page().label} value={positive(page().views) / max() * 100} />
        </Button>}
      </Each>
    </View>
  );
}

export interface ScoreFactor extends Option { weight: number; earned: number; improve?: Action }
export function ScoreBreakdown(p: {
  title: string; previous?: string; factors: readonly ScoreFactor[]; proposal?: {text: string; change: string; apply: Action};
}) {
  const score = computed(() => {
    let total = 0, earned = 0;
    for (const factor of p.factors) {
      if (!positive(factor.weight) || !real(factor.earned)) continue;
      total += factor.weight;
      earned += clamp(factor.earned, factor.weight);
    }
    return total ? Math.round(100 * earned / total) : null;
  });
  return (
    <View class="gap-2">
      <If when={score() !== null} else={<Row title={p.title} detail="—" />}>
        <HealthScore label={p.title} score={score() ?? 0} change={p.previous}
          factors={p.factors.map(f => ({...f, points: f.earned, maximum: f.weight,
            figure: show(f.earned) + " / " + show(f.weight)}))} />
      </If>
      <Actions actions={p.factors.flatMap(f => f.improve ? [f.improve] : [])} />
      <If when={p.proposal}>{item =>
        <View class="gap-2 rounded-xl bg-muted p-3">
          <Row title={item().text} detail={item().change} />
          <Chip active label={item().apply.label} disabled={item().apply.disabled} onPress={() => item().apply.run()} />
        </View>}
      </If>
    </View>
  );
}
