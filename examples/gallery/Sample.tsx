import { DevText as Text } from "dev-ui";
import { View, type JSX } from "nsh";

export function Sample(p: { title: string; children: JSX.Element }) {
  return (
    <View testID={"sample-" + p.title} class="gap-3 rounded-xl border border-border bg-card p-4">
      <Text role="header" class="text-base font-semibold text-foreground">{p.title}</Text>
      {p.children}
    </View>
  );
}
