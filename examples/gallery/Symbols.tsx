import { Clipboard, computed, signal, View, windowSize } from "nsh";
import { Button } from "nsh/base";
import { DevText, Icon, iconNames, loadDevFonts, StatusPill, type IconName } from "dev-ui";
import { Input } from "nsh-design/typography";
import { Chip, IconButton } from "../../src/parts.tsx";
import { t } from "./language.ts";

const symbols = ["git-pull-request", "file-diff", "flask-conical", "shield-check",
  "layers", "mouse-pointer-2", "pen-line", "shapes", "message-circle", "history"] as const;

export function TypeSpecimen() {
  const families = signal("");
  const wide = () => windowSize().width > 600;
  loadDevFonts().then(names => families.set(names.join(" / ")), error => families.set(String(error)));
  return (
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
  );
}

export function Symbols() {
  const size = signal(20);
  const name = signal<IconName>("workflow");
  const query = signal("");
  const selected = signal("");
  const available = signal(320);
  const icons = iconNames();
  const matching = computed(() => icons.filter(icon =>
    icon.replace(/-/g, "").includes(query().toLowerCase().replace(/[\s_-]/g, ""))));
  const width = () => Math.floor(available() / Math.max(2, Math.floor(available() / 100)));
  const snippet = () => '<Icon name="' + name() + '" size={' + size() + '} />';
  async function copy() {
    const source = snippet();
    try {
      selected.set(await Clipboard.writeText(source) === "failed" ? "error" : source);
    } catch { selected.set("error"); }
  }
  return (
    <View class="gap-4">
      <TypeSpecimen />
      <View class="gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <View class="flex-row flex-wrap items-center justify-between gap-2">
          <View class="flex-row items-center gap-2">
            <DevText role="header" class="text-lg font-semibold text-foreground">Lucide</DevText>
            <DevText class="rounded-md bg-muted px-2 py-1 text-xs tabular-nums text-muted-foreground">{matching().length}</DevText>
          </View>
          <View class="flex-row items-center gap-0.5">
            <Each of={[16, 20, 24, 32]}>{value =>
              <Chip quiet active={size() === value()} label={String(value())}
                onPress={() => { size.set(value()); selected.set(""); }} />}</Each>
          </View>
        </View>
        <View class="flex-row items-center gap-2 rounded-lg border border-border bg-background pl-3 focus-within:border-primary">
          <Icon name="search" class="text-muted-foreground" />
          <Input testID="icon-query" class="h-11 flex-1 text-sm text-foreground" value={query()}
            placeholder={t("Find an icon")} accessibilityLabel={t("Find an icon")} onChange={e => query.set(e.value)}
            onSubmit={() => { const first = matching()[0]; if (first) { name.set(first); selected.set(""); } }} />
          <If when={query()}><IconButton compact label={t("Clear icon search")} icon="x" onPress={() => query.set("")} /></If>
        </View>
        <View class="flex-row items-center gap-2 rounded-lg bg-muted px-3 py-1.5">
          <View class="size-10 items-center justify-center">
            <Icon name={name()} size={size()} testID="chosen-icon" class="text-primary" />
          </View>
          <DevText class="flex-1 font-mono text-xs leading-5 text-foreground">{snippet()}</DevText>
          <IconButton icon={selected() === snippet() ? "check" : "copy"} label={t("Copy TSX")} onPress={copy} />
        </View>
        <If when={selected()}><DevText accessibilityLiveRegion="polite" class="text-sm text-muted-foreground">
          {t(selected() === "error" ? "Clipboard unavailable" : "Copied TSX")}
        </DevText></If>
        <If when={!matching().length}><DevText class="text-sm text-muted-foreground">{t("No matching icons")}</DevText></If>
        <View class="flex-row flex-wrap" onLayout={e => { if (e.bounds.size.width) available.set(e.bounds.size.width); }}>
          <Each of={matching()} key={id => id}>{id =>
            <Button selected={id() === name()} accessibilityLabel={id()} testID={"icon-" + id()} style={{width: width()}}
              class="h-24 items-center justify-center gap-2 rounded-xl px-1 hover:bg-muted selected:bg-primary/10 focus-visible:ring-2"
              onPress={() => { name.set(id()); selected.set(""); }}>
              <Icon name={id()} size={size()} class={id() === name() ? "text-primary" : "text-foreground"} />
              <DevText class="text-center text-xs leading-4 text-muted-foreground line-clamp-2">{id()}</DevText>
            </Button>}
          </Each>
        </View>
      </View>
    </View>
  );
}
