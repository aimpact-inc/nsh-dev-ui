import { Text, View, type JSX } from "nsh";

export function Sample(p: { title: string; children: JSX.Element }) {
  return (
    <View testID={"sample-" + p.title} class="gap-3 rounded-xl border border-border bg-card p-4">
      <Text role="header" class="text-xs font-semibold text-primary">{p.title}</Text>
      {p.children}
    </View>
  );
}
