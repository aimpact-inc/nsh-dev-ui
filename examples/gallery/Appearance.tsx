import { colorScheme, setColorScheme, setTheme, signal, View, windowSize } from "nsh";
import { Button, Popover } from "nsh/base";
import { Icon, DevText as Text } from "dev-ui";
import { devTheme, type DevStyle } from "dev-ui/themes";

export const scheme = signal<"light" | "dark" | "system">("system");
export function changeScheme(id: string) {
  if (id !== "system" && id !== "light" && id !== "dark") return;
  scheme.set(id);
  setColorScheme(id);
}
const choices = [
  { id: "soft", label: "Soft", icon: "layers" },
  { id: "blueprint", label: "Blueprint", icon: "grid-2x2" },
  { id: "studio", label: "Studio", icon: "frame" },
] as const;

export function Appearance() {
  const open = signal(false);
  const style = signal<DevStyle>("soft");
  const dark = () => colorScheme() === "dark";
  const wide = () => windowSize().width >= 820;
  return (
    <View class={windowSize().width >= 760 ? "flex-1 flex-row items-center justify-end gap-1" : "flex-row items-center"}>
      <Popover open={open()} align="end" offset={6} margin={8} onOpenChange={e => open.set(e.open)}
        popupClass="w-48 gap-1 rounded-xl border border-border bg-card p-1.5 shadow-lg"
        trigger={<View testID="styles" accessible accessibilityLabel="Choose style"
          class="h-11 min-w-10 flex-row items-center justify-center gap-2 rounded-lg px-2 hover:bg-muted">
          <Icon name="palette" size={18} class="text-muted-foreground" />
          <If when={wide()}>
            <Text class="text-sm font-medium text-muted-foreground">{choices.find(c => c.id === style())?.label}</Text>
            <Icon name="chevron-down" size={14} class="text-muted-foreground" />
          </If>
        </View>}>
        <Each of={choices} key={c => c.id}>
          {c => <Button testID={"style-" + c().id} accessibilityLabel={c().label} selected={style() === c().id}
            class="min-h-11 flex-row items-center gap-3 rounded-lg px-3 hover:bg-muted selected:bg-primary/10 focus-visible:ring-2"
            onPress={() => { setTheme(devTheme(c().id)); style.set(c().id); open.set(false); }}>
            <Icon name={c().icon} class="text-muted-foreground" />
            <Text class="flex-1 text-sm font-medium text-foreground">{c().label}</Text>
            <If when={style() === c().id}><Icon name="check" class="text-primary" /></If>
          </Button>}
        </Each>
      </Popover>
      <Button testID="theme" class="min-h-11 min-w-10 flex-row items-center justify-center gap-2 rounded-lg px-2 hover:bg-muted focus-visible:ring-2"
        accessibilityLabel={dark() ? "Light" : "Dark"} onPress={() => changeScheme(dark() ? "light" : "dark")}>
        <Icon name={dark() ? "sun" : "moon"} class="text-muted-foreground" size={18} />
        <If when={wide()}><Text class="text-sm font-medium text-muted-foreground">{dark() ? "Light" : "Dark"}</Text></If>
      </Button>
    </View>
  );
}
