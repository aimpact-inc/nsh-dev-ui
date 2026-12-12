import { mount, setTheme, signal, View, windowSize } from "nsh";
import { DevText, Icon, loadDevFonts, StatusPill } from "dev-ui";
import { devTheme } from "dev-ui/themes";

const symbols = ["git-pull-request", "file-diff", "flask-conical", "shield-check",
  "layers", "mouse-pointer-2", "pen-line", "shapes", "message-circle", "history"] as const;

function TypeFixture() {
  const families = signal("");
  const wide = () => windowSize().width > 600;
  loadDevFonts().then(names => families.set(names.join(" / ")), error => families.set(String(error)));
  return (
    <View class={`flex-1 justify-center bg-background ${wide() ? "p-8" : "p-3"}`}>
      <View class={`rounded-2xl border border-border bg-card shadow-sm ${wide() ? "gap-6 p-7" : "gap-4 p-4"}`}>
        <View class="flex-row items-center gap-3">
          <View class="size-11 items-center justify-center rounded-xl bg-primary">
            <Icon name="workflow" testID="mark" size={22} class="text-primary-foreground" />
          </View>
          <View class="flex-1 gap-1">
            <DevText class="text-sm font-medium text-muted-foreground">{families()}</DevText>
            <DevText class={`font-semibold text-foreground ${wide() ? "text-2xl" : "text-lg"}`}
              style={{ letterSpacing: -0.55 }}>代码审阅 · Code review</DevText>
          </View>
          <If when={wide()}><StatusPill state="completed" label="32 项测试通过" /></If>
        </View>
        <View class="gap-3">
          <DevText testID="sample-body" class="text-base leading-6 text-foreground">审阅变更，确认后再提交。Review changes.</DevText>
          <View class="flex-row items-center gap-3 rounded-lg bg-muted px-4 py-3">
            <Icon name="square-terminal" class="text-muted-foreground" size={18} />
            <DevText testID="sample-code" class="font-mono text-sm text-foreground">const total = 1_024</DevText>
          </View>
        </View>
        <View class="flex-row items-center justify-between border-t border-border pt-5">
          <Each of={symbols} key={id => id}>
            {name => <Icon name={name()} size={wide() ? 21 : 18} class="text-foreground" />}
          </Each>
        </View>
      </View>
    </View>
  );
}
setTheme(devTheme("soft"));
mount(TypeFixture);
