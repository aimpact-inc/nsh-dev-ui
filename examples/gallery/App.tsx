import { colorScheme, mount, setColorScheme, signal, Text, View, windowSize } from "nsh";
import { Button } from "nsh/base";
import { WorkflowEditor, WhiteboardTemplate } from "dev-ui/templates";
import { Library } from "./Library.tsx";

function Action(p: { id: string; text: string; onPress: () => void; disabled?: boolean; active?: boolean }) {
  return (
    <Button testID={p.id} onPress={p.onPress} disabled={p.disabled} selected={p.active}
      class={`min-h-11 justify-center rounded-lg px-3 hover:bg-muted focus-visible:ring-2 disabled:opacity-40 ${p.active ? "bg-muted" : ""}`}>
      <Text class={p.active ? "text-sm font-semibold text-primary" : "text-sm font-medium text-muted-foreground"}>{p.text}</Text>
    </Button>
  );
}

function App() {
  const page = signal("flow");
  return (
    <View class="flex-1 bg-background">
      <View class="flex-row flex-wrap items-center justify-between gap-1 border-b border-border bg-card px-3 py-2">
        <If when={windowSize().width > 550}>
          <View class="flex-row items-center gap-3">
            <View class="size-8 items-center justify-center rounded-lg bg-primary">
              <Text class="font-mono text-sm font-bold text-primary-foreground">/&gt;</Text>
            </View>
            <Text class="text-base font-semibold text-foreground">Dev UI</Text>
            <Text class="text-sm text-muted-foreground">Review assistant</Text>
          </View>
        </If>
        <View class="flex-row items-center gap-1">
          <Action id="workflow" text="Workflow" active={page() === "flow"} onPress={() => page.set("flow")} />
          <Action id="library" text="Library" active={page() === "library"} onPress={() => page.set("library")} />
          <Action id="whiteboard" text="Whiteboard" active={page() === "board"} onPress={() => page.set("board")} />
        </View>
        <Action id="theme" text={colorScheme() === "dark" ? "Light" : "Dark"}
          onPress={() => setColorScheme(colorScheme() === "dark" ? "light" : "dark")} />
      </View>
      <If when={page() === "library"}><Library /></If>
      <View class={page() === "flow" ? "flex-1" : "hidden"}><WorkflowEditor /></View>
      <View class={page() === "board" ? "flex-1" : "hidden"}><WhiteboardTemplate /></View>
    </View>
  );
}
mount(App);
