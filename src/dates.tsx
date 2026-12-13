import { signal, View } from "nsh";
import { DatePicker as CalendarPicker, type DateRangePreset } from "nsh/base";
import { Text, Input, fonts as devFonts } from "nsh-design/typography";
import { Icon } from "nsh-design/icons";

function civilDate(day: string) {
  if (!/^\d{4}-\d\d-\d\d$/.test(day)) return null;
  const d = new Date(day + "T00:00:00Z");
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === day ? d : null;
}

/** Calendar dates only. Use UTC for arithmetic so local DST cannot change the day. */
export function parseDay(text: string, today: string): string | null {
  const input = text.trim().toLowerCase().replace(/^[一二三四五六七八九十两兩](?=天|周|週|个月|個月)/, n =>
    n === "两" || n === "兩" ? "2" : String("一二三四五六七八九十".indexOf(n) + 1));
  if (civilDate(input)) return input;
  const d = civilDate(today);
  if (!d) return null;
  const weekdays = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
  const weekday = weekdays.findIndex((name, i) => input === name || input === name.slice(0, 3)
    || input.replace("週", "周") === "周" + "日一二三四五六"[i] || input === "星期" + "日一二三四五六"[i]);
  const relative = /^in (\d{1,4}) (day|week|month)s?$/.exec(input) ?? /^(\d{1,4})\s*(天|周|週|个月|個月)[后後]$/.exec(input);
  if (input === "today" || input === "今天") return today;
  if (input === "tomorrow" || input === "明天") d.setUTCDate(d.getUTCDate() + 1);
  else if (weekday >= 0) d.setUTCDate(d.getUTCDate() + ((weekday - d.getUTCDay() + 7) % 7 || 7));
  else if (relative) {
    const count = Number(relative[1]);
    if (["month", "个月", "個月"].includes(relative[2]!)) {
      const original = d.getUTCDate();
      d.setUTCMonth(d.getUTCMonth() + count + 1, 0);
      d.setUTCDate(Math.min(original, d.getUTCDate()));
    } else {
      d.setUTCDate(d.getUTCDate() + count * (["week", "周", "週"].includes(relative[2]!) ? 7 : 1));
    }
  } else return null;
  return d.getUTCFullYear() > 9999 ? null : d.toISOString().slice(0, 10);
}

type DateRange = [string | null, string | null];
type DateProps = {
  label: string; presets?: readonly DateRangePreset[];
  format?: (day: string) => string; clearLabel?: string;
} & ({
  range?: false; value: string | null; onChange: (date: string | null) => void;
  typing?: { today: string; placeholder: string; invalid: string; parse?: typeof parseDay };
} | {
  range: true; value: DateRange | null; onChange: (range: DateRange | null) => void;
  typing?: never;
});

export function DatePicker(p: DateProps) {
  const draft = signal("");
  const invalid = signal(false);
  const label = () => {
    const days = Array.isArray(p.value) ? p.value : [p.value];
    return days.filter((d): d is string => !!d).map(d => p.format?.(d) ?? d).join(" – ") || p.label;
  };
  function reset() {
    draft.set("");
    invalid.set(false);
  }
  function read(text: string, submit: boolean) {
    if (p.range || !p.typing) return;
    draft.set(text);
    const parsed = (p.typing.parse ?? parseDay)(text, p.typing.today);
    invalid.set(submit && !parsed);
    if (parsed) {
      if (p.value !== parsed) p.onChange(parsed);
      if (submit) reset();
    }
  }
  return (
    <View class="gap-2">
      <If when={p.typing}>{typing =>
        <Input value={draft()} placeholder={typing().placeholder} accessibilityLabel={typing().placeholder}
          class="h-11 rounded-lg bg-muted px-3 text-sm text-foreground" onChange={e => read(e.value, false)}
          onSubmit={() => read(draft(), true)} />
      }</If>
      <If when={invalid()}><Text role="alert" class="text-xs text-destructive">{p.typing?.invalid}</Text></If>
      <CalendarPicker accessibilityLabel={p.label} presets={[...(p.presets ?? [])]} cleanable value={p.value}
        range={p.range} defaultMonth={p.typing?.today}
        trigger={<View class="min-h-11 flex-row items-center gap-2 rounded-lg border border-border px-3 py-2">
          <Icon name="calendar-days" class="text-muted-foreground" />
          <Text class="flex-1 text-sm text-foreground">{label()}</Text>
          <Icon name="chevron-down" class="text-muted-foreground" />
        </View>}
        clearButtonClass="size-10 items-center justify-center" clearButtonAccessibilityLabel={p.clearLabel ?? "Clear date"}
        clearButton={<Icon name="x" class="text-foreground" />}
        popupClass="rounded-xl border border-border bg-card p-3 shadow-lg" margin={8} offset={4}
        contentClass="gap-2" presetsClass="flex-row flex-wrap gap-1" calendarClass="gap-1"
        presetClass="rounded-lg bg-muted px-2 py-2 text-sm text-foreground hover:bg-primary/10"
        headerClass="flex-row items-center justify-between" rowClass="flex-row"
        itemClass="size-9 items-center justify-center rounded-lg text-sm text-foreground hover:bg-muted selected:bg-primary selected:text-primary-foreground disabled:opacity-40"
        itemStyle={{fontFamily: devFonts.sans}}
        onChange={e => {
          reset();
          if (p.range) p.onChange(Array.isArray(e.value) ? e.value : null);
          else p.onChange(typeof e.value === "string" ? e.value : null);
        }} />
    </View>
  );
}
