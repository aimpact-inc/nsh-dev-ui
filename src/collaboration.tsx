import { Text, Input } from "./typography.tsx";
import { signal, View, type JSX } from "nsh";
import { ContextMenu as NativeMenu, Tab, Tabs, Tooltip as NativeTooltip, type MenuButtonItem } from "nsh/base";
import { Actions, Chip, Row, type Action, type Option } from "./parts.tsx";

export function SegmentedControl(p: { options: readonly Option[]; value: string; label: string; onChange: (id: string) => void }) {
  return (
    <Tabs accessibilityLabel={p.label} indicatorClass="rounded-lg bg-card shadow-sm" class="h-11 flex-row self-start rounded-lg bg-muted p-1">
      <Each of={p.options} key={o => o.id}>
        {o => <Tab selected={p.value === o().id} disabled={o().disabled} class="justify-center px-3" onPress={() => p.onChange(o().id)}>
          <Text class={p.value === o().id ? "text-sm font-semibold text-foreground" : "text-sm text-muted-foreground"}>{o().label}</Text>
        </Tab>}
      </Each>
    </Tabs>
  );
}

export function Tooltip(p: { label: string; shortcut?: string; detail?: string; children: JSX.Element }) {
  return (
    <View tooltip={
      <NativeTooltip class="max-w-64 gap-1 rounded-lg bg-foreground px-3 py-2">
        <Text class="text-sm font-medium text-background">{p.label} {p.shortcut}</Text>
        <If when={p.detail}>{detail => <Text class="text-xs text-background">{detail()}</Text>}</If>
      </NativeTooltip>
    }>
      {p.children}
    </View>
  );
}

export function ContextMenu(p: { items: readonly MenuButtonItem[]; onSelect: (id: string) => void; children: JSX.Element }) {
  return <NativeMenu items={[...p.items]} trigger={p.children} onSelect={e => p.onSelect(e.id)} />;
}

export function SearchInput(p: {
  placeholder: string; query: string; onChange: (query: string) => void; onSearch: (query: string) => void;
  recent?: readonly string[]; scopes?: readonly Action[]; answer?: string;
}) {
  return (
    <View class="gap-2">
      <Input class="h-11 rounded-lg bg-muted px-3 text-sm text-foreground" value={p.query}
        placeholder={p.placeholder} accessibilityLabel={p.placeholder}
        onChange={e => p.onChange(e.value)} onSubmit={e => p.onSearch(e.text)} />
      <Actions actions={p.scopes ?? []} />
      <If when={!p.query}>
        <Each of={p.recent ?? []} key={q => q}>
          {q => <Chip icon="history" label={q()} onPress={() => { p.onChange(q()); p.onSearch(q()); }} />}
        </Each>
      </If>
      <If when={p.answer}>{answer => <Text class="text-sm text-foreground">{answer()}</Text>}</If>
    </View>
  );
}

export interface FormField extends Option {
  value: string;
  validate?: (value: string) => string | undefined;
}
export function Form(p: {
  fields: readonly FormField[]; onChange: (id: string, value: string) => void; onSubmit: () => void;
  submitLabel: string; draft?: Action;
}) {
  const attempted = signal(false);
  function submit() {
    attempted.set(true);
    if (!p.fields.some(f => !f.disabled && f.validate?.(f.value))) p.onSubmit();
  }
  return (
    <View class="gap-3">
      <Each of={p.fields} key={f => f.id}>
        {f => <View class="gap-1">
          <Text class="text-sm font-medium text-foreground">{f().label}</Text>
          <Input class="h-11 rounded-lg border border-border px-3 text-sm text-foreground" value={f().value}
            accessibilityLabel={f().label} placeholder={f().detail} disabled={f().disabled} onChange={e => p.onChange(f().id, e.value)} />
          <If when={attempted() && !f().disabled && f().validate?.(f().value)}>
            {message => <Text role="alert" class="text-xs text-destructive">{message()}</Text>}
          </If>
        </View>}
      </Each>
      <View class="flex-row flex-wrap gap-2">
        <If when={p.draft}>{draft => <Actions actions={[draft()]} />}</If>
        <Chip label={p.submitLabel} onPress={submit} active />
      </View>
    </View>
  );
}

export function Banner(p: { title: string; message: string; tone?: "info" | "success" | "warning"; actions?: readonly Action[]; art?: JSX.Element }) {
  return (
    <View class={"gap-2 rounded-lg border-l-4 bg-muted p-3 " + (p.tone === "warning" ? "border-warning" : p.tone === "success" ? "border-success" : "border-primary")}>
      <Row title={p.title} detail={p.message}>{p.art}</Row>
      <Actions actions={p.actions ?? []} />
    </View>
  );
}

export interface Comment {
  id: string;
  author: string;
  text: string;
  time?: string;
}
export function Comments(p: {
  comments: readonly Comment[]; placeholder: string; sendLabel: string; onSend: (text: string) => void;
  mentions?: readonly string[];
}) {
  const draft = signal("");
  const prefix = () => draft().match(/(?:^|\s)@([^\s]*)$/)?.[1];
  function send() {
    if (!draft().trim()) return;
    p.onSend(draft().trim());
    draft.set("");
  }
  return (
    <View class="gap-2">
      <Each of={p.comments} key={c => c.id}>
        {c => <View class="border-l-2 border-border pl-3">
          <Row title={c().author} detail={c().time} />
          <Text class="text-sm text-foreground">{c().text}</Text>
        </View>}
      </Each>
      <Input accessibilityLabel={p.placeholder} value={draft()} placeholder={p.placeholder}
        class="h-11 rounded-lg bg-muted px-3 text-sm text-foreground" onChange={e => draft.set(e.value)} onSubmit={send} />
      <If when={prefix() !== undefined}>
        <Each of={(p.mentions ?? []).filter(name => name.toLowerCase().startsWith((prefix() ?? "").toLowerCase()))} key={name => name}>
          {name => <Chip label={"@" + name()} onPress={() => draft.set(draft().slice(0, draft().lastIndexOf("@")) + "@" + name() + " ")} />}
        </Each>
      </If>
      <Chip icon="send" label={p.sendLabel} disabled={!draft().trim()} onPress={send} />
    </View>
  );
}

export function Notifications(p: {
  items: readonly (Option & { read: boolean })[]; unreadLabel: string; markLabel: string;
  onOpen: (id: string) => void; onMarkAll: () => void;
}) {
  const unread = signal(false);
  const pending = () => p.items.filter(n => !n.read);
  return (
    <View class="gap-2">
      <View class="flex-row flex-wrap gap-2">
        <Chip label={p.unreadLabel + " · " + pending().length} active={unread()} onPress={() => unread.set(!unread())} />
        <Chip icon="check-check" label={p.markLabel} disabled={!pending().length} onPress={p.onMarkAll} />
      </View>
      <Each of={unread() ? pending() : p.items} key={n => n.id}>
        {n => <Chip icon={n().read ? "check-check" : "circle-dot"} label={n().label} detail={n().detail} onPress={() => p.onOpen(n().id)} />}
      </Each>
    </View>
  );
}

export function ProfileMenu(p: {
  name: string; workspace: string; workspaces: readonly Option[]; onSwitch: (id: string) => void; actions: readonly Action[];
}) {
  const open = signal(false);
  return (
    <View class="gap-2">
      <Chip icon="user-round" label={p.name} detail={p.workspaces.find(w => w.id === p.workspace)?.label} expanded={open()} onPress={() => open.set(!open())} />
      <If when={open()}>
        <Each of={p.workspaces} key={w => w.id}>
          {w => <Chip label={w().label} active={p.workspace === w().id} disabled={w().disabled}
            onPress={() => { p.onSwitch(w().id); open.set(false); }} />}
        </Each>
        <Actions actions={p.actions} />
      </If>
    </View>
  );
}
