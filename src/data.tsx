import { Icon } from "./icons.tsx";
import { Text } from "./typography.tsx";
import { Canvas, colorScheme, signal, View } from "nsh";
import { DatePicker as CalendarPicker, Slider, type DateRangePreset } from "nsh/base";
import { Actions, Chip, Meter, Row, type Action, type Option } from "./parts.tsx";

export interface Series extends Option {
  values: readonly number[];
  color?: string;
  projectedFrom?: number;
}
export function LineChart(p: {
  series: readonly Series[]; labels: readonly string[]; format?: (value: number) => string;
  height?: number; compact?: boolean; controls?: readonly Action[];
}) {
  const hidden = signal<string[]>([]);
  const cursor = signal<number | undefined>(undefined);
  const visible = () => p.series.filter(s => !hidden().includes(s.id));
  const width = signal(1);
  const index = () => Math.min(cursor() ?? Infinity, p.labels.length - 1);
  const inspect = (x: number) => cursor.set(Math.max(0, Math.round(x / width() * (p.labels.length - 1))));
  const format = (v: number) => p.format ? p.format(v) : String(v);
  const values = () => visible().map(s => {
    const v = s.values[index()];
    return s.label + " " + (v === undefined || !Number.isFinite(v) ? "" : format(v));
  }).join("   ");
  return (
    <View class="gap-2">
      <If when={!p.compact}>
        <Actions actions={p.controls ?? []} />
        <View class="flex-row flex-wrap gap-2">
          <Each of={p.series} key={s => s.id}>
            {s => <Chip label={s().label} active={!hidden().includes(s().id)}
              disabled={visible().length === 1 && visible()[0]?.id === s().id}
              onPress={() => hidden.set(hidden().includes(s().id)
                ? hidden().filter(id => id !== s().id) : [...hidden(), s().id])} />}
          </Each>
        </View>
        <Row title={p.labels[index()] ?? ""} detail={values()} />
      </If>
      <Canvas accessible accessibilityLabel={values()} style={{ height: p.height ?? 144 }}
        onLayout={e => width.set(Math.max(1, e.bounds.size.width))}
        onMouseMove={e => inspect(e.position.x)} onMouseLeave={() => cursor.set(undefined)}
        onPress={e => inspect(e.position.x)}
        draw={(cx, size) => {
          const series = visible();
          const dark = colorScheme() === "dark";
          const colors = dark ? ["#bbacff", "#59d1ac", "#f4c478"] : ["#5642cc", "#11765c", "#935309"];
          let low = Infinity, high = -Infinity;
          for (const s of series) for (const v of s.values) if (Number.isFinite(v)) {
            low = Math.min(low, v);
            high = Math.max(high, v);
          }
          if (!Number.isFinite(low)) return;
          const x = (i: number) => i * size.width / Math.max(1, p.labels.length - 1);
          const y = (v: number) => low === high ? size.height / 2 : 5 + (high - v) / (high - low) * (size.height - 10);
          if (!p.compact) {
            cx.fillStyle = dark ? "#394057" : "#e6e7f0";
            for (let i = 0; i <= 4; i++) cx.fillRect(0, 4 + i * (size.height - 9) / 4, size.width, 1);
            if (index() >= 0) cx.fillRect(x(index()), 0, 1, size.height);
          }
          for (const s of series) {
            const color = s.color ?? colors[p.series.indexOf(s) % colors.length]!;
            cx.strokeStyle = color;
            cx.fillStyle = color;
            cx.lineWidth = 2;
            s.values.forEach((v, i) => {
              if (!Number.isFinite(v)) return;
              if (i && Number.isFinite(s.values[i-1])) {
                cx.setLineDash(i >= (s.projectedFrom ?? Infinity) ? [4, 4] : []);
                cx.beginPath();
                cx.moveTo(x(i-1), y(s.values[i-1]!));
                cx.lineTo(x(i), y(v));
                cx.stroke();
              }
              if (i === index() || s.values.length === 1) {
                cx.beginPath();
                cx.arc(x(i), y(v), 3, 0, Math.PI * 2);
                cx.fill();
              }
            });
          }
        }} />
    </View>
  );
}

export function StatCards(p: {
  stats: readonly (Series & { value: string })[]; periods?: readonly Action[];
}) {
  return (
    <View class="gap-2">
      <Actions actions={p.periods ?? []} />
      <View class="flex-row flex-wrap gap-2">
        <Each of={p.stats} key={s => s.id}>
          {s => <View class="min-w-32 flex-1 rounded-lg border border-border p-3">
            <Row title={s().label} detail={s().detail} />
            <Text class="text-xl font-semibold tabular-nums text-foreground">{s().value}</Text>
            <LineChart compact height={44} series={[s()]} labels={s().values.map(String)} />
          </View>}
        </Each>
      </View>
    </View>
  );
}

export function HealthScore(p: { score: number; label: string; factors: readonly Option[]; next?: Action }) {
  const selected = signal("");
  const score = () => Math.min(100, Math.max(0, p.score));
  return (
    <View class="gap-3">
      <View class="flex-row items-center gap-4">
        <View class="size-20 items-center justify-center">
          <Canvas class="absolute inset-0" draw={(cx, size) => {
            const r = size.width / 2;
            cx.lineWidth = 7;
            for (const [fraction, color] of [[1, "#b1bac944"], [score() / 100, colorScheme() === "dark" ? "#65dabb" : "#11765c"]] as const) {
              cx.beginPath();
              cx.strokeStyle = color;
              cx.arc(r, r, r - 5, -Math.PI / 2, (fraction * 2 - 0.5) * Math.PI);
              cx.stroke();
            }
          }} />
          <Text class="text-xl font-semibold text-foreground">{score()}</Text>
        </View>
        <Text class="flex-1 text-sm text-foreground">{p.label}</Text>
      </View>
      <Each of={p.factors} key={f => f.id}>
        {f => <Chip label={f().label} detail={selected() === f().id ? f().detail : undefined}
          expanded={selected() === f().id} onPress={() => selected.set(selected() === f().id ? "" : f().id)} />}
      </Each>
      <If when={p.next}>{a => <Actions actions={[a()]} />}</If>
    </View>
  );
}

export function SetLimit(p: {
  label: string; limit: number; max: number; spent: number; forecast: number; step?: number;
  format: (value: number) => string; onChange: (value: number) => void;
}) {
  return (
    <View class="gap-2">
      <Row title={p.label} detail={p.format(p.spent) + " / " + p.format(p.limit)}>
        <Icon name="arrow-up-right" class={p.forecast > p.limit ? "text-warning" : "text-muted-foreground"} />
        <Text class={p.forecast > p.limit ? "text-sm text-warning" : "text-sm text-muted-foreground"}>{p.format(p.forecast)}</Text>
      </Row>
      <Slider accessibilityLabel={p.label} min={0} max={p.max} step={p.step ?? 1} value={p.limit}
        class="h-10 justify-center" trackClass="h-2 rounded-full bg-muted" indicatorClass="rounded-full bg-primary"
        thumbClass="size-5 rounded-full border-2 border-primary bg-card shadow-sm"
        onChange={e => { if (typeof e.value === "number") p.onChange(e.value); }} />
    </View>
  );
}

export function DatePicker(p: {
  label: string; value: string | null; onChange: (date: string | null) => void;
  presets?: readonly DateRangePreset[];
}) {
  return (
    <CalendarPicker accessibilityLabel={p.label} presets={[...(p.presets ?? [])]} cleanable value={p.value}
      trigger={<View class="rounded-lg border border-border p-3"><Text class="text-sm text-foreground">{p.value ?? p.label}</Text></View>}
      popupClass="rounded-xl border border-border bg-card p-3 shadow-lg"
      onChange={e => { if (!Array.isArray(e.value)) p.onChange(e.value); }} />
  );
}

export interface CalendarEvent extends Option { day: string; start: number; end: number }
export function EventCalendar(p: {
  days: readonly Option[]; events: readonly CalendarEvent[]; onOpen: (id: string) => void;
  /** Minutes from the start of the local day. */
  hours: [number, number]; duration: number; suggestLabel: string;
  onSuggest: (slot: { day: string; start: number } | null) => void;
}) {
  const day = signal(p.days[0]?.id ?? "");
  const current = () => p.days.some(d => d.id === day()) ? day() : p.days[0]?.id ?? "";
  const schedule = (id: string) => p.events.filter(e => e.day === id).sort((a,b) => a.start - b.start);
  const time = (m: number) => Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
  function suggest() {
    if (p.duration <= 0) return p.onSuggest(null);
    for (const d of p.days) {
      let start = p.hours[0];
      for (const event of schedule(d.id)) {
        if (start + p.duration <= event.start) break;
        start = Math.max(start, event.end);
      }
      if (start + p.duration <= p.hours[1]) {
        day.set(d.id);
        return p.onSuggest({ day: d.id, start });
      }
    }
    p.onSuggest(null);
  }
  return (
    <View class="gap-2">
      <View class="flex-row flex-wrap gap-1">
        <Each of={p.days} key={d => d.id}>
          {d => <Chip label={d().label} active={d().id === current()} onPress={() => day.set(d().id)} />}
        </Each>
      </View>
      <Each of={schedule(current())} key={e => e.id}>
        {e => <Chip label={e().label} detail={time(e().start) + " – " + time(e().end)} onPress={() => p.onOpen(e().id)} />}
      </Each>
      <Chip label={p.suggestLabel} onPress={suggest} />
    </View>
  );
}

export function MeetingCard(p: {
  title: string; now: number; start: number; end: number; join: Action;
  countdown: (ms: number) => string; inProgress: string; finished: string;
}) {
  return (
    <View class="gap-2">
      <Row title={p.title} detail={p.now < p.start ? p.countdown(p.start - p.now) : p.now < p.end ? p.inProgress : p.finished}>
        <Actions actions={[p.join]} />
      </Row>
      <Meter label={p.title} value={100 * (p.now - p.start) / Math.max(1, p.end - p.start)} />
    </View>
  );
}
