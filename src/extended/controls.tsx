import { computed, signal, View, type JSX } from "nsh";
import { NumberInput, OtpInput, Slider as Track, type SliderValue } from "nsh/base";
import {
  Badge as DesignBadge,
  Button as DesignButton,
  Progress as DesignProgress,
  type BadgeVariant,
  type ButtonVariant,
} from "nsh-design";
import { Text, fonts as devFonts, Input } from "nsh-design/typography";
import { Icon, type IconName } from "nsh-design/icons";
import { Actions, Chip, IconButton, Row, type Action, type Option } from "../parts.tsx";

const badgeTones = {
  neutral: "secondary",
  accent: "info",
  success: "success",
  warning: "warning",
  danger: "danger",
} as const satisfies Record<string, BadgeVariant>;

export function Badge(p: {
  label: string; tone?: keyof typeof badgeTones; icon?: IconName; dot?: boolean;
  remove?: { label: string; run: () => void };
}) {
  const variant = () => badgeTones[p.tone ?? "neutral"];
  const pill = () => (
    <DesignBadge variant={variant()}>
      <If when={p.icon || p.dot}><Icon name={p.icon ?? "circle-dot"} size={14} /></If>
      {p.label}
    </DesignBadge>
  );
  return (
    <If when={p.remove} else={pill()}>
      {a => (
        <View class="self-start flex-row items-center gap-1">
          {pill()}
          <DesignButton variant="ghost" size="icon-xs" hitSlop={6} accessibilityLabel={a().label}
            onPress={() => a().run()} class="rounded-full">
            <Icon name="x" size={14} />
          </DesignButton>
        </View>
      )}
    </If>
  );
}

type Variant = "primary" | "soft" | "line" | "ghost" | "danger";
const buttonVariants: Record<Variant, ButtonVariant> = {
  primary: "default", soft: "secondary", line: "outline", ghost: "ghost", danger: "destructive",
};
export interface ButtonAction extends Option {
  variant?: Variant; busy?: string; done?: string; selected?: boolean; shortcut?: string;
  run: () => void | Promise<void>;
}
export function Buttons(p: { actions: readonly ButtonAction[]; onError?: (id: string, error: unknown) => void }) {
  return (
    <View class="flex-row flex-wrap gap-2">
      <Each of={p.actions} key={a => a.id}>
        {item => {
          const pending = signal(false);
          const error = signal("");
          const variant = () => item().variant ?? "soft";
          const label = () => item().busy || item().done || item().label;
          const isBusy = () => !!item().busy || pending();
          const icon = () => isBusy() ? undefined : item().done ? "check" : item().icon;
          async function press() {
            const action = item();
            if (pending() || action.disabled || action.busy) return;
            error.set("");
            pending.set(true);
            try { await action.run(); }
            catch (reason) {
              if (p.onError) p.onError(action.id, reason);
              else error.set(reason instanceof Error ? reason.message : String(reason));
            } finally { pending.set(false); }
          }
          return (
            <View class="shrink gap-1">
              <DesignButton testID={"action-" + item().id} variant={buttonVariants[variant()]}
                accessibilityLabel={label()} selected={item().selected} loading={isBusy()}
                disabled={!!item().disabled || isBusy()} onPress={press}>
                <If when={icon()}>{i => <Icon name={i()} />}</If>
                {label()}
                <If when={item().shortcut}>{s => <Text class="font-mono text-xs">{s()}</Text>}</If>
              </DesignButton>
              <If when={error()}><Text role="alert" class="text-sm text-destructive">{error()}</Text></If>
            </View>
          );
        }}
      </Each>
    </View>
  );
}

export function Progress(p: {
  title: string; state: "indeterminate" | "running" | "paused" | "error" | "complete";
  steps: readonly { label: string; total: number; unit?: string }[];
  step: number; value: number; message?: string; action?: Action;
  meters?: readonly { label: string; value: number; max: number; warnAt?: number; note?: string }[];
}) {
  const current = () => p.steps[p.step];
  const icon = () => ({running: "loader-circle", paused: "circle-pause", complete: "circle-check",
    error: "circle-alert", indeterminate: "clock"} as const)[p.state];
  const fraction = (n: number, max: number) => max > 0 && Number.isFinite(n) ? Math.min(1, Math.max(0, n / max)) : 0;
  const pct = () => p.state === "complete" ? 100 : 100 * fraction(
    p.step + fraction(p.value, current()?.total ?? 0), p.steps.length);
  return (
    <View class="gap-2">
      <Row title={p.title} detail={p.message ?? current()?.label} icon={icon()}
        iconClass={p.state === "error" ? "text-destructive" : "text-primary"}>
        <If when={p.action}>{a => <Actions actions={[a()]} />}</If>
      </Row>
      <DesignProgress accessibilityLabel={p.title} value={p.state === "indeterminate" ? undefined : pct()}
        valueText={p.state === "indeterminate" ? "" : `${Math.round(pct())}%`}
        tone={p.state === "error" ? "warning" : "default"} />
      <If when={p.state !== "indeterminate"}>
        <View class="flex-row justify-between gap-3">
          <Text class="shrink text-xs tabular-nums text-muted-foreground">{current() ? [p.value, "/", current()!.total, current()!.unit].join(" ").trim() : ""}</Text>
          <Text class="text-xs font-semibold tabular-nums text-foreground">{Math.round(pct())}%</Text>
        </View>
      </If>
      <Each of={p.meters ?? []}>{m =>
        <View class="gap-1">
          <Row title={m().label} detail={m().note}>
            <Text class="text-sm tabular-nums text-foreground">{m().value} / {m().max}</Text>
          </Row>
          <DesignProgress size="sm" accessibilityLabel={m().label} value={100 * fraction(m().value, m().max)}
            valueText={`${m().value} / ${m().max}`}
            tone={m().value >= (m().warnAt ?? Infinity) ? "warning" : "default"} />
        </View>}
      </Each>
    </View>
  );
}

export function Slider(p: {
  label: string; value: SliderValue; min: number; max: number; step?: number;
  format?: (value: number) => string; onChange: (value: SliderValue) => void;
  stops?: readonly {value: number; label: string}[]; rangeLabels?: [string, string]; disabled?: boolean;
}) {
  const show = (v: number) => p.format?.(v) ?? String(v);
  const range = () => Array.isArray(p.value) ? p.value.map(show).join(" – ") : show(p.value);
  return (
    <View class="gap-1">
      <Row title={p.label}><Text class="text-sm font-semibold tabular-nums text-primary">{range()}</Text></Row>
      <Track class="h-10 justify-center" min={p.min} max={p.max} value={p.value} step={p.step ?? 1}
        disabled={p.disabled || p.max <= p.min} accessibilityLabel={p.rangeLabels?.[1] ?? p.label}
        startAccessibilityLabel={p.rangeLabels?.[0]}
        trackClass="h-2 rounded-full bg-muted" indicatorClass="rounded-full bg-primary"
        thumbClass="size-5 rounded-full border-2 border-primary bg-card shadow-sm" onChange={e => p.onChange(e.value)} />
      <If when={p.stops?.length}>
        <View class="flex-row flex-wrap justify-between gap-2">
          <Each of={p.stops ?? []}>{s => <Chip label={s().label} active={p.value === s().value}
            disabled={p.disabled || Array.isArray(p.value) || s().value < p.min || s().value > p.max}
            onPress={() => p.onChange(s().value)} />}</Each>
        </View>
      </If>
    </View>
  );
}

export function NumberField(p: {
  label: string; value: number | null; min?: number; max?: number; step?: number; disabled?: boolean;
  prefix?: string; unit?: string; hint?: string; onChange: (value: number | null) => void;
}) {
  return (
    <Row title={p.label} detail={p.hint}>
      <NumberInput accessibilityLabel={p.label} min={p.min} max={p.max} step={p.step} value={p.value}
        disabled={p.disabled} onChange={e => p.onChange(e.value)} class="h-11 flex-row items-center gap-1 rounded-lg border border-border"
        inputStyle={{fontFamily: devFonts.sans}} inputClass="w-16 text-center text-sm tabular-nums text-foreground"
        prefix={<Text class="text-xs text-muted-foreground">{p.prefix ?? ""}</Text>}
        suffix={<Text class="text-xs text-muted-foreground">{p.unit ?? ""}</Text>}
        decrementButtonClass="size-10 items-center justify-center" incrementButtonClass="size-10 items-center justify-center"
        decrementButton={<Icon name="minus" />} incrementButton={<Icon name="plus" />} />
    </Row>
  );
}

export function OtpField(p: {
  label: string; length?: number; value: string; onChange: (code: string) => void;
  onComplete?: (code: string) => void; status?: "idle" | "checking" | "error" | "success"; message?: string;
}) {
  return (
    <View class="gap-2">
      <Text class="text-sm font-medium text-foreground">{p.label}</Text>
      <OtpInput accessibilityLabel={p.label} length={p.length ?? 6} groups={2} masked value={p.value}
        disabled={p.status === "checking" || p.status === "success"} class="flex-row gap-3"
        groupClass="flex-row gap-1" cellStyle={{fontFamily: devFonts.mono}}
        cellClass={"h-11 w-9 rounded-lg border bg-card text-center text-base text-foreground focus:border-primary " +
          (p.status === "error" ? "border-destructive" : "border-border")}
        onChange={e => p.onChange(e.value)} onComplete={e => p.onComplete?.(e.value)} />
      <If when={p.message}><Text class={"text-xs " + (p.status === "error" ? "text-destructive" : "text-muted-foreground")}>{p.message}</Text></If>
    </View>
  );
}

export function MultiSelect(p: {
  label: string; options: readonly Option[]; value: readonly string[]; onChange: (ids: string[]) => void;
  placeholder: string; clearLabel?: string; empty: string; limit?: number;
}) {
  const query = signal("");
  const rows = computed(() => p.options.filter(o =>
    (o.label + " " + (o.detail ?? "")).toLowerCase().includes(query().trim().toLowerCase())));
  function toggle(id: string) {
    if (p.value.includes(id)) p.onChange(p.value.filter(v => v !== id));
    else if (p.value.length < (p.limit ?? Infinity)) p.onChange([...p.value, id]);
  }
  return (
    <View class="gap-2">
      <View class="flex-row items-center gap-2 rounded-lg border border-border pl-3 focus-within:border-primary">
        <Icon name="search" class="text-muted-foreground" />
        <Input class="h-11 flex-1 text-sm text-foreground" accessibilityLabel={p.label} placeholder={p.placeholder}
          value={query()} onChange={e => query.set(e.value)} />
        <If when={p.clearLabel && p.value.length}>
          <IconButton compact icon="x" label={p.clearLabel!} onPress={() => p.onChange([])} />
        </If>
      </View>
      <View class="flex-row flex-wrap gap-2">
        <Each of={rows()} key={o => o.id}>{o => <Chip label={o().label} detail={o().detail}
          icon={p.value.includes(o().id) ? "check" : o().icon} active={p.value.includes(o().id)}
          disabled={o().disabled || (!p.value.includes(o().id) && p.value.length >= (p.limit ?? Infinity))}
          onPress={() => toggle(o().id)} />}</Each>
        <If when={!rows().length}><Text class="text-sm text-muted-foreground">{p.empty}</Text></If>
      </View>
    </View>
  );
}

export interface WizardStep extends Option {
  options?: readonly Option[]; content?: JSX.Element;
}
export function Stepper(p: {
  steps: readonly WizardStep[]; index: number; values: Readonly<Record<string, string>>;
  onChoose: (step: string, choice: string) => void; onStep: (index: number) => void;
  labels: { back: string; next: string; finish: string }; onFinish: () => void;
  busy?: boolean; error?: string;
}) {
  const current = () => p.steps[p.index];
  const last = () => p.index === p.steps.length - 1;
  return (
    <View class="gap-3">
      <View class="flex-row flex-wrap items-center gap-2">
        <Each of={p.steps} key={s => s.id}>{(s, i) =>
          <Chip icon={i() < p.index ? "circle-check" : undefined} active={i() === p.index} quiet
            label={s().label} disabled={p.busy || i() > p.index} onPress={() => p.onStep(i())} />}
        </Each>
      </View>
      <If when={current()}>{s =>
        <View class="gap-3">
          <If when={s().detail}><Text class="text-sm text-foreground">{s().detail}</Text></If>
          {s().content}
          <View class="flex-row flex-wrap gap-2">
            <Each of={s().options ?? []} key={o => o.id}>
              {o => <Chip label={o().label} detail={o().detail} active={p.values[s().id] === o().id}
                disabled={o().disabled || p.busy} onPress={() => p.onChoose(s().id, o().id)} />}
            </Each>
          </View>
          <If when={p.error}><Text role="alert" class="text-sm text-destructive">{p.error}</Text></If>
          <View class="flex-row justify-end gap-2">
            <Chip quiet label={p.labels.back} disabled={p.busy || p.index < 1} onPress={() => p.onStep(p.index - 1)} />
            <Chip active label={last() ? p.labels.finish : p.labels.next}
              disabled={p.busy || (!!s().options?.length && !s().options?.some(o => !o.disabled && p.values[s().id] === o.id))}
              onPress={() => last() ? p.onFinish() : p.onStep(p.index + 1)} />
          </View>
        </View>
      }</If>
    </View>
  );
}
