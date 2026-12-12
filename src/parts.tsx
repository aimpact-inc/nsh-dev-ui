import { Text, View, type JSX } from "nsh";
import { Button, Progress } from "nsh/base";

export interface Option {
  id: string;
  label: string;
  detail?: string;
  disabled?: boolean;
}
export interface Action extends Option {
  run: () => void;
}

export function Chip(p: {
  label: string; onPress: () => void; active?: boolean; disabled?: boolean;
  testID?: string; detail?: string; expanded?: boolean;
}) {
  return (
    <Button testID={p.testID} onPress={p.onPress} disabled={p.disabled} selected={p.active}
      expanded={p.expanded} accessibilityLabel={p.label}
      class="min-h-10 justify-center rounded-lg bg-muted px-3 py-2 hover:opacity-80 selected:bg-primary disabled:opacity-50 focus-visible:ring-2">
      <Text class={p.active ? "text-sm font-medium text-primary-foreground" : "text-sm font-medium text-foreground"}>{p.label}</Text>
      <If when={p.detail}>{detail => <Text class={p.active ? "text-xs text-primary-foreground" : "text-xs text-muted-foreground"}>{detail()}</Text>}</If>
    </Button>
  );
}

export function Actions(p: { actions: readonly Action[] }) {
  return (
    <View class="flex-row flex-wrap items-center gap-2">
      <Each of={p.actions} key={a => a.id}>
        {a => <Chip label={a().label} detail={a().detail} disabled={a().disabled} onPress={() => a().run()} />}
      </Each>
    </View>
  );
}

export function Meter(p: { value: number; label: string }) {
  return <Progress accessibilityLabel={p.label} value={p.value} trackClass="h-1.5 rounded-full bg-muted"
    indicatorClass="h-full rounded-full bg-primary" />;
}

export function Row(p: { title: string; detail?: string; children?: JSX.Element }) {
  return (
    <View class="flex-row flex-wrap items-center gap-3 py-1">
      <View class="min-w-24 flex-1 gap-1">
        <Text class="text-sm font-medium text-foreground">{p.title}</Text>
        <If when={p.detail}>{d => <Text class="text-xs text-muted-foreground">{d()}</Text>}</If>
      </View>
      {p.children}
    </View>
  );
}
