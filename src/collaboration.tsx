import { signal, View, type JSX } from "nsh";
import { RadioGroup, Radio, type Placement } from "nsh/base";
import {
  ContextMenu as DesignContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuSub,
  Popover,
  Tabs,
  TabsList,
  TabsTrigger,
  Tooltip as DesignTooltip,
} from "nsh-design";
import { Text } from "nsh-design/typography";
import { Icon } from "nsh-design/icons";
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
      <Tabs value={p.value} onValueChange={p.onChange} class="self-start">
        <TabsList accessibilityLabel={p.label}>
          <Each of={p.options} key={o => o.id}>
            {o => (
              <TabsTrigger value={o().id} accessibilityLabel={o().label} disabled={o().disabled}>
                <If when={o().icon}>{i => <Icon name={i()} />}</If>
                {o().label}
              </TabsTrigger>
            )}
          </Each>
        </TabsList>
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
  const content = () => p.detail ? `${p.label}\n${p.detail}` : p.label;
  return (
    <DesignTooltip content={content()} shortcut={p.shortcut} placement={p.placement} delay={p.delay} class="self-start">
      {p.children}
    </DesignTooltip>
  );
}

export interface ContextAction extends Option {
  shortcut?: string;
  checked?: boolean;
  destructive?: boolean;
  inline?: boolean;
  items?: readonly ContextAction[];
}

function MenuRows(p: { items: readonly ContextAction[]; onSelect: (id: string) => void }) {
  return (
    <Each of={p.items} key={item => item.id}>
      {item => (
        <If when={item().items?.length} else={
          <If when={item().checked !== undefined} else={
            <ContextMenuItem icon={item().icon} shortcut={item().shortcut} disabled={item().disabled}
              variant={item().destructive ? "destructive" : "default"} onSelect={() => p.onSelect(item().id)}>
              {item().label}
            </ContextMenuItem>
          }>
            <ContextMenuCheckboxItem checked={!!item().checked} disabled={item().disabled}
              shortcut={item().shortcut} onSelect={() => p.onSelect(item().id)}>
              {item().label}
            </ContextMenuCheckboxItem>
          </If>
        }>
          <If when={item().inline} else={
            <ContextMenuSub label={item().label} icon={item().icon} disabled={item().disabled}>
              <MenuRows items={item().items!} onSelect={p.onSelect} />
            </ContextMenuSub>
          }>
            <ContextMenuSeparator />
            <If when={item().label}><ContextMenuLabel>{item().label}</ContextMenuLabel></If>
            <MenuRows items={item().items!} onSelect={p.onSelect} />
          </If>
        </If>
      )}
    </Each>
  );
}

export function ContextMenu(p: {
  items: readonly ContextAction[]; onSelect: (id: string) => void; children: JSX.Element;
  title?: string; disabled?: boolean; onOpenChange?: (open: boolean) => void;
}) {
  return (
    <DesignContextMenu disabled={p.disabled} class="min-w-52" trigger={p.children} onOpenChange={p.onOpenChange}>
      <If when={p.title}>{title => <ContextMenuLabel>{title()}</ContextMenuLabel>}</If>
      <MenuRows items={p.items} onSelect={p.onSelect} />
    </DesignContextMenu>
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
    <Popover open={open()} offset={6} align="end" margin={8} class="w-72 p-3"
      onOpenChange={next => { open.set(next); if (!next) keys.set(false); }}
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
