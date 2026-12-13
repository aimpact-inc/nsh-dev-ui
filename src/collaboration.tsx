import { signal, View, type JSX } from "nsh";
import {
  ContextMenu as NativeMenu, MenuItem, MenuSeparator, Submenu, Popover, RadioGroup, Radio, Tab, Tabs, Tooltip as NativeTooltip,
  type Placement,
} from "nsh/base";
import { Text } from "nsh-design/typography";
import { Icon, type IconName } from "nsh-design/icons";
import { bannerSurface } from "./palette.ts";
import { Actions, Chip, Row, type Action, type Option } from "./parts.tsx";

export function SegmentedControl(p: {
  options: readonly Option[]; value: string; label: string; onChange: (id: string) => void; as?: "tabs" | "radio";
}) {
  function label(option: () => Option) {
    return (
      <View class="flex-row items-center gap-1.5">
        <If when={option().icon}>{i => <Icon name={i()} class={option().id === p.value ? "text-primary" : "text-muted-foreground"} />}</If>
        <Text class={p.value === option().id ? "text-sm font-semibold text-foreground" : "text-sm text-muted-foreground"}>{option().label}</Text>
      </View>
    );
  }
  return (
    <If when={p.as === "radio"} else={
      <Tabs accessibilityLabel={p.label} indicatorClass="rounded-lg bg-card shadow-sm" class="h-11 flex-row self-start rounded-lg bg-muted p-1">
        <Each of={p.options} key={o => o.id}>
          {o => <Tab selected={p.value === o().id} accessibilityLabel={o().label} disabled={o().disabled}
            class="justify-center px-3 disabled:opacity-50" onPress={() => p.onChange(o().id)}>{label(o)}</Tab>}
        </Each>
      </Tabs>
    }>
      <RadioGroup axis="horizontal" accessibilityLabel={p.label} class="flex-row flex-wrap self-start rounded-lg bg-muted p-1">
        <Each of={p.options} key={o => o.id}>
          {o => <Radio checked={p.value === o().id} accessibilityLabel={o().label} disabled={o().disabled}
            class="h-9 justify-center rounded-md px-2 checked:bg-card checked:shadow-sm disabled:opacity-50"
            onChange={e => { if (e.checked) p.onChange(o().id); }}>{label(o)}</Radio>}
        </Each>
      </RadioGroup>
    </If>
  );
}

export function Tooltip(p: {
  label: string; shortcut?: string; detail?: string; children: JSX.Element; delay?: number; placement?: Placement;
}) {
  return (
    <View class="self-start" tooltip={
      <NativeTooltip placement={p.placement} delay={p.delay} offset={6} class="max-w-64 gap-1 rounded-lg bg-foreground px-3 py-2">
        <View class="flex-row items-center gap-3">
          <Text class="text-sm font-medium text-background">{p.label}</Text>
          <If when={p.shortcut}>{key => <Text class="font-mono text-xs text-background">{key()}</Text>}</If>
        </View>
        <If when={p.detail}>{detail => <Text class="text-xs text-background">{detail()}</Text>}</If>
      </NativeTooltip>
    }>{p.children}</View>
  );
}

export interface ContextAction extends Option {
  shortcut?: string;
  checked?: boolean;
  destructive?: boolean;
  inline?: boolean;
  items?: readonly ContextAction[];
}

const menuRow = "min-h-10 min-w-48 flex-row items-center gap-2 rounded-lg px-3 hover:bg-muted focus:bg-muted disabled:opacity-40";
function MenuRows(p: { items: readonly ContextAction[]; onSelect: (id: string) => void }) {
  return (
    <Each of={p.items} key={item => item.id}>
      {item => {
        const label = () => (
          <View class="flex-1 flex-row items-center gap-2">
            <If when={item().icon}>{icon => <Icon name={icon()} class="text-muted-foreground" />}</If>
            <Text class={item().destructive ? "flex-1 text-sm text-destructive" : "flex-1 text-sm text-foreground"}>{item().label}</Text>
            <If when={item().shortcut}>{key => <Text class="font-mono text-xs text-muted-foreground">{key()}</Text>}</If>
          </View>
        );
        return (
          <If when={item().items?.length} else={
            <MenuItem class={menuRow} checked={item().checked} disabled={item().disabled} accessibilityLabel={item().label}
              indicator={<Icon name="check" class="text-primary" />} destructive={item().destructive} onSelect={() => p.onSelect(item().id)}>
              {label()}
            </MenuItem>
          }>
            <If when={item().inline} else={
              <Submenu offset={4} disabled={item().disabled}
                trigger={<View class={menuRow} accessibilityLabel={item().label}>{label()}<Icon name="chevron-right" /></View>}
                back={<View class={menuRow}><Icon name="chevron-left" />{label()}</View>}>
                <MenuRows items={item().items!} onSelect={p.onSelect} />
              </Submenu>
            }>
              <MenuSeparator class="my-1 h-px bg-border" />
              <If when={item().label}><Text class="px-3 py-1 text-xs text-muted-foreground">{item().label}</Text></If>
              <MenuRows items={item().items!} onSelect={p.onSelect} />
            </If>
          </If>
        );
      }}
    </Each>
  );
}

export function ContextMenu(p: {
  items: readonly ContextAction[]; onSelect: (id: string) => void; children: JSX.Element;
  title?: string; disabled?: boolean; onOpenChange?: (open: boolean) => void;
}) {
  return (
    <NativeMenu margin={8} disabled={p.disabled}
      popupClass="min-w-52 rounded-xl border border-border bg-card p-1 shadow-lg"
      trigger={p.children} onOpenChange={e => p.onOpenChange?.(e.open)}>
      <If when={p.title}>{title => <Text class="px-3 py-1 text-xs text-muted-foreground">{title()}</Text>}</If>
      <MenuRows items={p.items} onSelect={p.onSelect} />
    </NativeMenu>
  );
}

const banners = {
  info: "border-primary bg-primary/10", success: "border-success bg-success/10", warning: "border-warning bg-warning/10",
  neutral: "border-border bg-muted",
  get blue() { return bannerSurface("blue"); },
  get violet() { return bannerSurface("violet"); },
  get amber() { return bannerSurface("amber"); },
};

export function Banner(p: {
  title: string; message: string; tone?: keyof typeof banners; actions?: readonly Action[]; art?: JSX.Element;
  dismiss?: Action;
}) {
  return (
    <View class={"gap-3 rounded-xl border-l-4 p-4 " + banners[p.tone ?? "info"]} role={p.tone === "warning" ? "alert" : "group"}>
      <Row title={p.title} detail={p.message}
        icon={p.tone === "warning" ? "triangle-alert" : p.tone === "success" ? "circle-check" : "info"}
        iconClass={p.tone === "warning" ? "text-warning" : p.tone === "success" ? "text-success" : "text-primary"}>
        {p.art}
      </Row>
      <If when={p.actions || p.dismiss}>
        <View class="flex-row flex-wrap items-center gap-2">
          <If when={p.actions}>{actions => <Actions actions={actions()} />}</If>
          <If when={p.dismiss}>{a => <Chip quiet label={a().label} icon="x" disabled={a().disabled} onPress={() => a().run()} />}</If>
        </View>
      </If>
    </View>
  );
}

export function ProfileMenu(p: {
  name: string; email?: string; workspace: string; workspaces: readonly Option[]; onSwitch: (id: string) => void;
  actions: readonly Action[];
  theme?: {label: string; choices: readonly Option[]; value: string; onChange: (id: string) => void};
  shortcuts?: {label: string; items: readonly Option[]};
}) {
  const open = signal(false);
  const keys = signal(false);
  const current = () => p.workspaces.find(w => w.id === p.workspace);
  return (
    <Popover open={open()} offset={6} align="end" margin={8}
      onOpenChange={e => { open.set(e.open); if (!e.open) keys.set(false); }}
      popupClass="w-72 rounded-xl border border-border bg-card p-3 shadow-lg"
      trigger={
        <View class="min-h-11 flex-row items-center gap-3 rounded-lg bg-muted px-3 py-2" accessible accessibilityLabel={p.name}>
          <Icon name="user-round" class="text-foreground" />
          <View class="flex-1"><Row title={p.name} detail={current()?.label} /></View>
          <Icon name="chevrons-up-down" class="text-muted-foreground" />
        </View>
      }>
      <View class="gap-2" onKeyDown={e => { if (e.key === "?" && p.shortcuts) keys.set(!keys()); }}>
        <Row title={p.name} detail={p.email} icon="user-round" />
        <View class="gap-1 border-t border-border pt-2">
          <Each of={p.workspaces} key={w => w.id}>
            {w => <Chip quiet label={w().label} detail={w().detail}
              icon={p.workspace === w().id ? "check" : w().icon ?? "layers"} active={p.workspace === w().id} disabled={w().disabled}
              onPress={() => { p.onSwitch(w().id); open.set(false); keys.set(false); }} />}
          </Each>
        </View>
        <If when={p.theme}>{theme =>
          <SegmentedControl as="radio" label={theme().label} options={theme().choices} value={theme().value} onChange={theme().onChange} />
        }</If>
        <If when={p.shortcuts}>{shortcuts =>
          <View class="gap-1">
            <Chip label={shortcuts().label} quiet icon="command" expanded={keys()} onPress={() => keys.set(!keys())} />
            <If when={keys()}>
              <Each of={shortcuts().items} key={k => k.id}>
                {k => <Row title={k().label}><Text class="font-mono text-xs text-muted-foreground">{k().detail}</Text></Row>}
              </Each>
            </If>
          </View>
        }</If>
        <Actions actions={p.actions.map(a => ({...a, run: () => { open.set(false); keys.set(false); a.run(); }}))} />
      </View>
    </Popover>
  );
}
