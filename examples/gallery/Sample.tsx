import { DevText as Text } from "dev-ui";
import { context, View, windowSize, type Accessor, type JSX } from "nsh";
import { displayName, type ComponentName } from "./inventory.ts";

export const SampleFilter = context<Accessor<ComponentName | null>>(() => null);

export function Sample(p: { title: ComponentName; children: JSX.Element }) {
  const filter = SampleFilter();
  return (
    <If when={!filter() || p.title === filter()}>
      <View testID={"sample-" + p.title} class="gap-4 rounded-xl border border-border bg-card p-5 shadow-sm">
        <View class="flex-row flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <Text role="header" class="text-base font-semibold text-foreground">{displayName(p.title)}</Text>
          <If when={windowSize().width > 640}>
            <Text class="font-mono text-xs text-muted-foreground">{"<" + p.title + " />"}</Text>
          </If>
        </View>
        {p.children}
      </View>
    </If>
  );
}
