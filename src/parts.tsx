import { token, View, type JSX } from "nsh";
import { Button } from "nsh/base";
import { motion } from "nsh-design/motion";
import { Text } from "nsh-design/typography";
import { Icon, type IconName } from "nsh-design/icons";

export { IconButton, Meter, Switch } from "nsh-design";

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

export function Chip(p: ButtonProps & { detail?: string; icon?: IconName; quiet?: boolean }) {
  const color = () => p.active ? "text-primary-foreground" : "text-foreground";
  return (
    <Button testID={p.testID} style={{borderRadius: Math.min(12, token("radius"))}} onPress={p.onPress} disabled={p.disabled} selected={p.active}
      expanded={p.expanded} accessibilityLabel={p.label}
      class={`min-h-10 flex-row items-center justify-center gap-2 rounded-lg px-3 py-2 disabled:opacity-50 focus-visible:ring-2 ${motion.color} ${p.active ? "bg-primary hover:opacity-90" : p.quiet ? "hover:bg-muted" : "bg-muted hover:opacity-80"}`}>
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
