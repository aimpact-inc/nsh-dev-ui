import { colorScheme, setColorScheme, setTheme, signal, View, windowSize } from "nsh";
import { Button } from "nsh/base";
import { Popover } from "nsh-design";
import { Icon, DevText as Text } from "dev-ui";
import { choices } from "./brand.ts";
import { t } from "./language.ts";

export const scheme = signal<"light" | "dark" | "system">("system");
export function changeScheme(id: string) {
  if (id !== "system" && id !== "light" && id !== "dark") return;
  scheme.set(id);
  setColorScheme(id);
}

export function Appearance() {
  const open = signal(false);
  const style = signal<typeof choices[number]["id"]>(choices[0].id);
  const dark = () => colorScheme() === "dark";
  const wide = () => windowSize().width >= 820;
  return (
    <View class={windowSize().width >= 760 ? "flex-1 flex-row items-center justify-end gap-1" : "flex-row items-center"}>
      <Popover open={open()} align="end" offset={6} margin={8} onOpenChange={open.set}
        class="w-48 gap-1 p-1.5"
        trigger={<View testID="styles" accessible accessibilityLabel={t("Choose style")}
          class="h-11 min-w-10 flex-row items-center justify-center gap-2 rounded-lg px-2 hover:bg-muted">
          <Icon name="palette" size={18} class="text-muted-foreground" />
          <If when={wide()}>
            <Text class="text-sm font-medium text-muted-foreground">{t(choices.find(c => c.id === style())!.label)}</Text>
            <Icon name="chevron-down" size={14} class="text-muted-foreground" />
          </If>
        </View>}>
        <Each of={choices} key={c => c.id}>
          {c => <Button testID={"style-" + c().id} accessibilityLabel={t(c().label)} selected={style() === c().id}
            class="min-h-11 flex-row items-center gap-3 rounded-lg px-3 hover:bg-muted selected:bg-primary/10 focus-visible:ring-2"
            onPress={() => { setTheme(c().theme); style.set(c().id); open.set(false); }}>
            <Icon name={c().icon} class="text-muted-foreground" />
            <Text class="flex-1 text-sm font-medium text-foreground">{t(c().label)}</Text>
            <If when={style() === c().id}><Icon name="check" class="text-primary" /></If>
          </Button>}
        </Each>
      </Popover>
      <Button testID="theme" class="min-h-11 min-w-10 flex-row items-center justify-center gap-2 rounded-lg px-2 hover:bg-muted focus-visible:ring-2"
        accessibilityLabel={t(dark() ? "Light" : "Dark")} onPress={() => changeScheme(dark() ? "light" : "dark")}>
        <Icon name={dark() ? "sun" : "moon"} class="text-muted-foreground" size={18} />
        <If when={wide()}><Text class="text-sm font-medium text-muted-foreground">{t(dark() ? "Light" : "Dark")}</Text></If>
      </Button>
    </View>
  );
}
