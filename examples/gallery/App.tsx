import { colorScheme, mount, setColorScheme, signal, View, windowSize } from "nsh";
import { Button } from "nsh/base";
import { DevText as Text, Icon } from "dev-ui";
import { WorkflowEditor, WhiteboardTemplate } from "dev-ui/templates";
import { Library } from "./Library.tsx";

const pages = [
  { id: "workflow", label: "Workflow", icon: "workflow" },
  { id: "whiteboard", label: "Whiteboard", icon: "layers" },
  { id: "library", label: "Library", icon: "layout-grid" },
] as const;

function App() {
  const page = signal<typeof pages[number]["id"]>("workflow");
  const dark = () => colorScheme() === "dark";
  const wide = () => windowSize().width >= 760;
  return (
    <View class="flex-1 bg-background">
      <View class={`flex-row items-center gap-1 border-b border-border bg-card py-2 ${wide() ? "px-5" : "px-2"}`}>
        <If when={wide()}>
          <View class="flex-1 flex-row items-center gap-2.5">
            <View class="size-8 items-center justify-center rounded-lg bg-primary">
              <Icon name="code-xml" size={21} class="text-primary-foreground" />
            </View>
            <Text class="text-lg font-bold text-foreground" style={{ letterSpacing: -0.6 }}>Dev UI</Text>
          </View>
        </If>
        <View role="tablist" accessibilityLabel="Examples"
          class={`flex-row items-center gap-0.5 rounded-xl bg-muted p-1 ${wide() ? "" : "flex-1"}`}>
          <Each of={pages} key={item => item.id}>
            {item => {
              const active = () => item().id === page();
              const color = () => active() ? "text-primary" : "text-muted-foreground";
              return (
                <Button testID={item().id} role="tab" selected={active()} accessibilityLabel={item().label}
                  class={`h-9 flex-row items-center justify-center gap-2 rounded-lg focus-visible:ring-2 ${wide() ? "px-4" : "flex-1"} ${active() ? "bg-card shadow-sm" : "hover:bg-card/50"}`}
                  onPress={() => page.set(item().id)}>
                  <If when={windowSize().width > 480}><Icon name={item().icon} class={color()} size={17} /></If>
                  <Text class={`font-semibold ${color()} ${windowSize().width < 400 ? "text-xs" : "text-sm"}`}>{item().label}</Text>
                </Button>
              );
            }}
          </Each>
        </View>
        <View class={wide() ? "flex-1 items-end" : "items-end"}>
          <Button testID="theme" class="min-h-11 min-w-11 flex-row items-center justify-center gap-2 rounded-lg px-2 hover:bg-muted focus-visible:ring-2"
            accessibilityLabel={dark() ? "Light" : "Dark"} onPress={() => setColorScheme(dark() ? "light" : "dark")}>
            <Icon name={dark() ? "sun" : "moon"} class="text-muted-foreground" size={18} />
            <If when={wide()}><Text class="text-sm font-medium text-muted-foreground">{dark() ? "Light" : "Dark"}</Text></If>
          </Button>
        </View>
      </View>
      <If when={page() === "library"}><Library /></If>
      <View class={page() === "workflow" ? "flex-1" : "hidden"}><WorkflowEditor /></View>
      <View class={page() === "whiteboard" ? "flex-1" : "hidden"}><WhiteboardTemplate shortcuts={page() === "whiteboard"} /></View>
    </View>
  );
}
mount(App);
