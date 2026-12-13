import { computed, signal, Scroll, View } from "nsh";
import { Button } from "nsh/base";
import { Input, Text } from "nsh-design/typography";
import { Icon } from "nsh-design/icons";
import { Actions, Chip, Row, type Action, type Option } from "../parts.tsx";
import { DatePicker } from "../dates.tsx";
import { Badge, NumberField } from "./controls.tsx";

function Choices(p: {
  label: string; options: readonly Option[]; value?: string; onSelect: (id: string) => void;
  placeholder?: string; empty: string; onCreate?: (query: string) => void; createLabel?: string;
}) {
  const query = signal("");
  const rows = computed(() => p.options.filter(o =>
    [o.label, o.id, o.detail].join(" ").toLowerCase().includes(query().toLowerCase().trim())));
  return (
    <View class="gap-2">
      <If when={p.placeholder}>
        <Input class="h-11 rounded-lg bg-muted px-3 text-sm text-foreground" value={query()} placeholder={p.placeholder}
          accessibilityLabel={p.placeholder} onChange={e => query.set(e.value)} onSubmit={() => {
            const choice = rows().find(o => !o.disabled);
            if (choice) p.onSelect(choice.id);
          }} />
      </If>
      <Scroll class="max-h-64" keyboardShouldPersistTaps="handled">
        <Each of={rows()} key={o => o.id}>
          {o => <Button selected={p.value === o().id} disabled={o().disabled} accessibilityLabel={o().label}
            class="min-h-11 flex-row items-center gap-2 rounded-lg px-3 py-2 hover:bg-muted selected:bg-primary/10 disabled:opacity-50 focus-visible:ring-2"
            onPress={() => p.onSelect(o().id)}>
            <If when={o().icon}>{icon => <Icon name={icon()} class="text-muted-foreground" />}</If>
            <Text class="flex-1 text-sm text-foreground">{o().label}</Text>
            <If when={o().detail}>{t => <Text class="shrink text-xs text-muted-foreground">{t()}</Text>}</If>
            <If when={p.value === o().id}><Icon name="check" class="text-primary" /></If>
          </Button>}
        </Each>
        <If when={!rows().length}><Text class="py-2 text-sm text-muted-foreground">{p.empty}</Text></If>
      </Scroll>
      <If when={p.onCreate && p.createLabel && query().trim()}>
        <Chip label={p.createLabel!} icon="plus" detail={query().trim()} onPress={() => p.onCreate?.(query().trim())} />
      </If>
    </View>
  );
}

export function CountrySelect(p: {
  countries: readonly { code: string; name: string; currency: string }[];
  value?: string; label: string; placeholder: string; empty: string; onChange: (code: string) => void;
}) {
  const open = signal(false);
  const current = () => p.countries.find(c => c.code === p.value);
  return (
    <View class="gap-2">
      <Row title={p.label} detail={current()?.currency}>
        <Chip label={current()?.name ?? p.label} expanded={open()} icon="chevrons-up-down" onPress={() => open.set(!open())} />
      </Row>
      <If when={open()}>
        <Choices label={p.label} options={p.countries.map(c => ({id: c.code, label: c.name, detail: c.code + " · " + c.currency}))}
          placeholder={p.placeholder} value={p.value} empty={p.empty} onSelect={id => { p.onChange(id); open.set(false); }} />
      </If>
    </View>
  );
}

export interface Currency { code: string; rate: number; decimals?: number; name?: string }
export interface Exchange { from: string; to: string; amount: number | null }
/** Rates are units of each currency per one shared base unit, supplied by the host. */
export function convertAmount(input: Exchange, currencies: readonly Currency[]) {
  const from = currencies.find(c => c.code === input.from);
  const to = currencies.find(c => c.code === input.to);
  if (!from || !to || !Number.isFinite(from.rate) || from.rate <= 0 || !Number.isFinite(to.rate) ||
      to.rate <= 0 || input.amount === null || input.amount < 0) return null;
  const result = input.amount * (to.rate / from.rate);
  return Number.isFinite(result) ? result : null;
}
export function CurrencyConverter(p: {
  currencies: readonly Currency[]; value: Exchange; onChange: (value: Exchange) => void;
  labels: { from: string; to: string; swap: string; unavailable: string }; updated?: string;
}) {
  const editing = signal<"from" | "to" | null>(null);
  const result = () => {
    const value = convertAmount(p.value, p.currencies);
    const decimals = p.currencies.find(c => c.code === p.value.to)?.decimals ?? 2;
    return value === null ? p.labels.unavailable : value.toFixed(Math.max(0, Math.min(decimals, 12))) + " " + p.value.to;
  };
  return (
    <View class="gap-3">
      <NumberField label={p.labels.from} value={p.value.amount} unit={p.value.from} min={0} step={0.01}
        onChange={amount => p.onChange({...p.value, amount})} />
      <View class="flex-row flex-wrap items-center gap-2">
        <Chip label={p.value.from} icon="chevron-down" expanded={editing() === "from"}
          onPress={() => editing.set(editing() === "from" ? null : "from")} />
        <Chip quiet label={p.labels.swap} icon="repeat" onPress={() => {
          editing.set(null);
          p.onChange({amount: convertAmount(p.value, p.currencies), from: p.value.to, to: p.value.from});
        }} />
        <Chip label={p.value.to} icon="chevron-down" expanded={editing() === "to"}
          onPress={() => editing.set(editing() === "to" ? null : "to")} />
      </View>
      <If when={editing()}>{side =>
        <Choices label={p.labels[side()]} empty={p.labels.unavailable} value={p.value[side()]}
          options={p.currencies.map(c => ({id: c.code, label: c.code, detail: c.name}))}
          onSelect={id => { p.onChange({...p.value, [side()]: id}); editing.set(null); }} />}
      </If>
      <Row title={p.labels.to} detail={p.updated}><Text class="text-xl font-semibold tabular-nums text-foreground">{result()}</Text></Row>
    </View>
  );
}

export interface FilterRule { field: string; value: string; negate?: boolean }
export interface FilterField extends Option { options: readonly Option[] }
export function FilterMenu(p: {
  fields: readonly FilterField[]; value: readonly FilterRule[]; onChange: (filters: FilterRule[]) => void;
  labels: { add: string; is: string; isNot: string; clear: string; remove: string; empty: string };
  results?: readonly Action[];
}) {
  const open = signal(false);
  const field = signal<string | null>(null);
  const negate = signal(false);
  const selected = () => p.fields.find(f => f.id === field());
  const describe = (rule: FilterRule) => {
    const f = p.fields.find(f => f.id === rule.field);
    return [f?.label ?? rule.field, rule.negate ? p.labels.isNot : p.labels.is,
      f?.options.find(o => o.id === rule.value)?.label ?? rule.value].join(" ");
  };
  return (
    <View class="gap-3">
      <View class="flex-row flex-wrap items-center gap-2">
        <Each of={p.value}>{(rule, i) => <Badge tone="accent" label={describe(rule())}
          remove={{label: p.labels.remove + " " + describe(rule()), run: () => p.onChange(p.value.filter((_, j) => j !== i()))}} />}</Each>
        <Chip label={p.labels.add} icon="list-filter" expanded={open()} onPress={() => { open.set(!open()); field.set(null); negate.set(false); }} />
        <If when={p.value.length}><Chip quiet label={p.labels.clear} onPress={() => p.onChange([])} /></If>
      </View>
      <If when={open()}>
        <View class="gap-2 rounded-lg border border-border p-2">
          <View class="flex-row flex-wrap gap-2">
            <Each of={p.fields} key={f => f.id}>{f => <Chip icon={f().icon} active={f().id === field()} label={f().label}
              onPress={() => field.set(f().id)} disabled={f().disabled} />}</Each>
          </View>
          <If when={selected()}>{f => <View class="gap-2">
            <View class="flex-row gap-2">
              <Chip active={!negate()} label={p.labels.is} onPress={() => negate.set(false)} />
              <Chip active={negate()} label={p.labels.isNot} onPress={() => negate.set(true)} />
            </View>
            <Choices label={f().label} options={f().options} empty={p.labels.empty} onSelect={id => {
              const keep = p.value.filter(rule => rule.field !== f().id || rule.value !== id);
              p.onChange([...keep, {field: f().id, value: id, negate: negate()}]);
              open.set(false);
            }} />
          </View>}</If>
        </View>
      </If>
      <If when={p.results}>{rows =>
        <If when={rows().length} else={<Text class="text-sm text-muted-foreground">{p.labels.empty}</Text>}>
          <Actions actions={rows()} />
        </If>}
      </If>
    </View>
  );
}

export interface DataRef { source: string; name: string }
export interface DataSource extends Option {
  fields: readonly { name: string; type: string; sample?: string }[];
}
export function DataPicker(p: {
  fields: readonly (Option & { refs: readonly DataRef[] })[]; sources: readonly DataSource[];
  onChange: (field: string, refs: DataRef[]) => void;
  labels: { insert: string; remove: string; search: string; empty: string };
}) {
  const editing = signal<string | null>(null);
  const options = computed(() => p.sources.flatMap(s => s.fields.map(f => ({
    id: JSON.stringify([s.id, f.name]), ref: {source: s.id, name: f.name}, label: s.label + " · " + f.name,
    detail: [f.type, f.sample].filter(Boolean).join(" · "), icon: s.icon,
  }))));
  return (
    <View class="gap-3">
      <Each of={p.fields} key={f => f.id}>{f =>
        <View class="gap-2">
          <Row title={f().label}>
            <Chip label={p.labels.insert} icon="plus" expanded={editing() === f().id} disabled={f().disabled}
              onPress={() => editing.set(editing() === f().id ? null : f().id)} />
          </Row>
          <View class="flex-row flex-wrap gap-2">
            <Each of={f().refs}>{(r, i) => <Badge label={(p.sources.find(s => s.id === r().source)?.label ?? r().source) + " · " + r().name}
              tone="accent" remove={f().disabled ? undefined : {label: p.labels.remove + " " + r().name,
                run: () => p.onChange(f().id, f().refs.filter((_, j) => i() !== j))}} />}</Each>
          </View>
          <If when={editing() === f().id && !f().disabled}>
            <Choices label={f().label} placeholder={p.labels.search} empty={p.labels.empty} options={options()}
              onSelect={id => {
                const item = options().find(o => o.id === id);
                if (item) p.onChange(f().id, [...f().refs, item.ref]);
                editing.set(null);
              }} />
          </If>
        </View>}
      </Each>
    </View>
  );
}

export function ContextSwitcher(p: {
  segments: readonly (Option & { items: readonly Option[]; search?: string })[];
  value: Readonly<Record<string, string>>; onChange: (key: string, value: string) => void;
  empty: string; create?: {label: string; run: (key: string, query: string) => void};
}) {
  const active = signal<string | null>(null);
  const selected = () => p.segments.find(s => active() === s.id);
  return (
    <View class="gap-2">
      <View class="flex-row flex-wrap gap-2">
        <Each of={p.segments} key={s => s.id}>
          {s => <Chip icon={s().icon} detail={s().label} disabled={s().disabled} expanded={active() === s().id}
            label={s().items.find(o => o.id === p.value[s().id])?.label ?? s().label}
            onPress={() => active.set(active() === s().id ? null : s().id)} />}
        </Each>
      </View>
      <If when={selected()}>{s =>
        <Choices label={s().label} options={s().items} value={p.value[s().id]} placeholder={s().search} empty={p.empty}
          onSelect={id => { p.onChange(s().id, id); active.set(null); }} createLabel={p.create?.label}
          onCreate={p.create ? query => { p.create?.run(s().id, query); active.set(null); } : undefined} />}</If>
    </View>
  );
}

export type DayInterval = [string, string];
export function DateRangePicker(p: {
  label: string; value: [string | null, string | null] | null; onChange: (dates: [string | null, string | null] | null) => void;
  presets?: readonly { label: string; range: DayInterval }[];
  clearLabel?: string; format?: (day: string) => string; apply?: { label: string; run: (range: DayInterval) => void };
}) {
  const valid = () => p.value?.[0] && p.value[1] && p.value[0] <= p.value[1];
  return (
    <View class="gap-2">
      <DatePicker range label={p.label} value={p.value} clearLabel={p.clearLabel} format={p.format} onChange={p.onChange} />
      <View class="flex-row flex-wrap gap-2">
        <Each of={p.presets ?? []}>{preset => <Chip label={preset().label}
          active={preset().range[0] === p.value?.[0] && preset().range[1] === p.value?.[1]}
          onPress={() => p.onChange([...preset().range])} />}</Each>
        <If when={p.apply}>{apply => <Chip label={apply().label} icon="check" active disabled={!valid()}
          onPress={() => { if (valid()) apply().run([p.value![0]!, p.value![1]!]); }} />}</If>
      </View>
    </View>
  );
}

export interface AgendaEntry extends Option {
  time: string; past?: boolean; people?: readonly string[]; notes?: readonly string[]; action?: Action;
}
export function Agenda(p: { title: string; items: readonly AgendaEntry[]; now?: string; empty?: string }) {
  const open = signal<string | null>(null);
  return (
    <View class="gap-2">
      <Row title={p.title} detail={p.now} icon="calendar-clock" />
      <If when={!p.items.length}><Text class="text-sm text-muted-foreground">{p.empty}</Text></If>
      <Each of={p.items} key={i => i.id}>{item =>
        <View class="gap-1 border-t border-border py-1">
          <Button expanded={open() === item().id} accessibilityLabel={item().label}
            class="min-h-11 flex-row items-center gap-3 rounded-lg px-2 hover:bg-muted focus-visible:ring-2"
            onPress={() => open.set(open() === item().id ? null : item().id)}>
            <Text class="text-sm tabular-nums text-muted-foreground">{item().time}</Text>
            <Icon name={item().past ? "circle-check" : "circle-dot"} class={item().past ? "text-muted-foreground" : "text-primary"} />
            <Text class={"flex-1 text-sm font-medium " + (item().past ? "text-muted-foreground" : "text-foreground")}>{item().label}</Text>
            <Icon name={open() === item().id ? "chevron-up" : "chevron-down"} />
          </Button>
          <If when={open() === item().id}>
            <View class="gap-2 pl-4">
              <Row title={item().detail ?? item().label} detail={item().people?.join(", ")} />
              <Each of={item().notes ?? []}>{n => <Text class="text-sm text-muted-foreground">{n()}</Text>}</Each>
              <If when={item().action}>{a => <Actions actions={[a()]} />}</If>
            </View>
          </If>
        </View>}
      </Each>
    </View>
  );
}
