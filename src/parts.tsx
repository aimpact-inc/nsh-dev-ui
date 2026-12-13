import { token, View, type JSX } from "nsh";
import { Button, Progress, Switch, Tooltip } from "nsh/base";
import { Text } from "./typography.tsx";
import { Icon, type IconName } from "./icons.tsx";

export interface Option {
  id: string;
  label: string;
  icon?: IconName;
  detail?: string;
  disabled?: boolean;
}
export interface Action extends Option {
  run: () => void;
}

interface ButtonProps {
  label: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
  testID?: string;
  expanded?: boolean;
}

export function IconButton(p: ButtonProps & {
  icon: IconName;
  shortcut?: string;
  size?: number;
  compact?: boolean;
}) {
  return (
    <View tooltip={<Tooltip class="flex-row items-center gap-3 rounded-lg bg-foreground px-3 py-2">
      <Text class="text-xs font-medium text-background">{p.label}</Text>
      <If when={p.shortcut}>{s => <Text class="font-mono text-xs text-background">{s()}</Text>}</If>
    </Tooltip>}>
      <Button testID={p.testID} accessibilityLabel={p.label} disabled={p.disabled}
        expanded={p.expanded} selected={p.active} onPress={p.onPress}
        class={`items-center justify-center rounded-lg hover:bg-muted focus-visible:ring-2 disabled:opacity-40 selected:bg-primary/10 ${p.compact ? "size-9" : "size-11"}`}>
        <Icon name={p.icon} size={p.size ?? 18} class={p.active ? "text-primary" : "text-foreground"} />
      </Button>
    </View>
  );
}

export function Chip(p: ButtonProps & { detail?: string; icon?: IconName; quiet?: boolean }) {
  const color = () => p.active ? "text-primary-foreground" : "text-foreground";
  return (
    <Button testID={p.testID} style={{borderRadius: Math.min(12, token("radius"))}} onPress={p.onPress} disabled={p.disabled} selected={p.active}
      expanded={p.expanded} accessibilityLabel={p.label}
      class={`min-h-10 flex-row items-center justify-center gap-2 rounded-lg px-3 py-2 disabled:opacity-50 focus-visible:ring-2 ${p.active ? "bg-primary hover:opacity-90" : p.quiet ? "hover:bg-muted" : "bg-muted hover:opacity-80"}`}>
      <If when={p.icon}>{i => <Icon name={i()} class={color()} />}</If>
      <View class="shrink gap-0.5">
        <Text class={"text-sm font-medium " + color()}>{p.label}</Text>
        <If when={p.detail}>{detail => <Text class={p.active ? "text-xs text-primary-foreground" : "text-xs text-muted-foreground"}>{detail()}</Text>}</If>
      </View>
    </Button>
  );
}

export function Actions(p: { actions: readonly Action[] }) {
  return (
    <View class="flex-row flex-wrap items-center gap-2">
      <Each of={p.actions} key={a => a.id}>
        {a => <Chip label={a().label} icon={a().icon} detail={a().detail} disabled={a().disabled} onPress={() => a().run()} />}
      </Each>
    </View>
  );
}

export function Meter(p: { value: number; label: string }) {
  return <Progress accessibilityLabel={p.label} value={Number.isFinite(p.value) ? Math.min(100, Math.max(0, p.value)) : 0}
    trackClass="h-1.5 rounded-full bg-muted" indicatorClass="h-full rounded-full bg-primary" />;
}

export function Row(p: {
  title: string; detail?: string; children?: JSX.Element; icon?: IconName; iconClass?: string;
}) {
  return (
    <View class="flex-row flex-wrap items-center gap-3 py-1">
      <If when={p.icon}>{i => <Icon name={i()} class={p.iconClass ?? "text-muted-foreground"} size={17} />}</If>
      <View class="min-w-24 flex-1 gap-1">
        <Text class="text-sm font-medium text-foreground">{p.title}</Text>
        <If when={p.detail}>{d => <Text class="text-xs leading-4 text-muted-foreground">{d()}</Text>}</If>
      </View>
      {p.children}
    </View>
  );
}


export function Toggle(p: {
  label: string; checked: boolean; disabled?: boolean; onChange: (value: boolean) => void;
}) {
  return (
    <Switch accessibilityLabel={p.label} checked={p.checked} disabled={p.disabled} hitSlop={8}
      trackClass="h-6 w-11 rounded-full bg-muted-foreground p-1 checked:bg-primary disabled:opacity-50"
      thumbClass="size-4 rounded-full bg-white checked:translate-x-5" onChange={e => p.onChange(e.checked)} />
  );
}
