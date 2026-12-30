import { mount, setTheme, signal, View, windowSize } from "nsh";
import { Button } from "nsh/base";
import { setUiStrings } from "nsh-design";
import { DevText as Text, Icon } from "dev-ui";
import { WorkflowEditor, WhiteboardTemplate } from "dev-ui/templates";
import { choices } from "./brand.ts";
import { Appearance } from "./Appearance.tsx";
import { Library } from "./Library.tsx";
import { lang, t } from "./language.ts";
import * as chinese from "./templates.zh.ts";

const pages = [
  { id: "workflow", label: "Workflow", icon: "workflow" },
  { id: "whiteboard", label: "Whiteboard", icon: "layers" },
  { id: "library", label: "Library", icon: "layout-grid" },
] as const;

function App() {
  const page = signal<typeof pages[number]["id"]>("workflow");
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
        <View role="tablist" accessibilityLabel={t("Examples")}
          class={`flex-row items-center gap-0.5 rounded-xl bg-muted p-1 ${wide() ? "" : "flex-1"}`}>
          <Each of={pages} key={item => item.id}>
            {item => {
              const active = () => item().id === page();
              const color = () => active() ? "text-primary" : "text-muted-foreground";
              return (
                <Button testID={item().id} role="tab" selected={active()} accessibilityLabel={t(item().label)}
                  class={`h-9 flex-row items-center justify-center gap-2 rounded-lg focus-visible:ring-2 ${wide() ? "px-4" : "flex-1"} ${active() ? "bg-card shadow-sm" : "hover:bg-card/50"}`}
                  onPress={() => page.set(item().id)}>
                  <If when={windowSize().width > 480}><Icon name={item().icon} class={color()} size={17} /></If>
                  <Text class={`font-semibold ${color()} ${windowSize().width < 400 ? "text-xs" : "text-sm"}`}>{t(item().label)}</Text>
                </Button>
              );
            }}
          </Each>
        </View>
        <Appearance />
      </View>
      <If when={page() === "library"}><Library /></If>
      <View class={page() === "workflow" ? "flex-1" : "hidden"}><WorkflowEditor labels={lang === "zh" ? chinese.workflow : undefined} /></View>
      <View class={page() === "whiteboard" ? "flex-1" : "hidden"}><WhiteboardTemplate shortcuts={page() === "whiteboard"} labels={lang === "zh" ? chinese.whiteboard : undefined} /></View>
    </View>
  );
}
if (lang === "zh") {
  setUiStrings(() => ({ close: "关闭", loading: "加载中", select: "请选择", dismiss: title => `关闭 ${title}` }));
}
setTheme(choices[0].theme);
mount(App);
