import { signal, View } from "nsh";
import { Button } from "nsh/base";
import { Text, Input } from "nsh-design/typography";
import { Icon } from "nsh-design/icons";
import { Actions, Chip, IconButton, Row, type Action, type Option } from "./parts.tsx";

export interface Comment {
  id: string;
  author: string;
  text: string;
  time?: string;
  agreed?: boolean;
  agreements?: number;
}

export function Comments(p: {
  comments: readonly Comment[]; placeholder: string; sendLabel: string; onSend: (text: string) => void;
  mentions?: readonly string[];
  agree?: { label: string; undo: string; onChange: (id: string, value: boolean) => void };
  thread?: { resolved: boolean; resolve: string; reopen: string; onChange: (resolved: boolean) => void };
}) {
  const draft = signal("");
  const prefix = () => draft().match(/(?:^|\s)@([^\s]*)$/)?.[1];
  const options = () => prefix() === undefined ? [] :
    (p.mentions ?? []).filter(name => name.toLowerCase().startsWith(prefix()!.toLowerCase()));
  function mention(name: string) {
    draft.set(draft().slice(0, draft().lastIndexOf("@")) + "@" + name + " ");
  }
  function send() {
    if (!draft().trim() || p.thread?.resolved) return;
    p.onSend(draft().trim());
    draft.set("");
  }
  return (
    <View class="gap-3">
      <Each of={p.comments} key={c => c.id}>
        {(c, i) => <View class={i() ? "ml-4 gap-1 border-l-2 border-border pl-4" : "gap-1"}>
          <View class="flex-row items-center gap-2">
            <View class="size-8 items-center justify-center rounded-full bg-primary/10">
              <Text class="text-sm font-semibold text-primary">{c().author.slice(0, 1)}</Text>
            </View>
            <Text class="flex-1 text-sm font-semibold text-foreground">{c().author}</Text>
            <If when={c().time}>{time => <Text class="text-xs text-muted-foreground">{time()}</Text>}</If>
            <If when={p.agree}>{agree =>
              <IconButton compact label={c().agreed ? agree().undo : agree().label} icon="thumbs-up" active={c().agreed}
                onPress={() => agree().onChange(c().id, !c().agreed)} />
            }</If>
            <If when={(c().agreements ?? 0) > 0}><Text class="text-xs tabular-nums text-muted-foreground">{c().agreements}</Text></If>
          </View>
          <Text class="text-sm leading-5 text-foreground">
            <Each of={c().text.split(/(@[\p{L}\p{N}_.-]+)/u)}>{part =>
              <Text class={part().startsWith("@") && (!p.mentions || p.mentions.includes(part().slice(1)))
                ? "font-medium text-primary" : "text-foreground"}>{part()}</Text>
            }</Each>
          </Text>
        </View>}
      </Each>
      <If when={!p.thread?.resolved}>
        <Input accessibilityLabel={p.placeholder} value={draft()} placeholder={p.placeholder}
          class="h-11 rounded-lg bg-muted px-3 text-sm text-foreground" onChange={e => draft.set(e.value)}
          onSubmit={() => { const first = options()[0]; if (first) mention(first); else send(); }} />
        <Each of={options()} key={name => name}>
          {name => <Chip icon="user-round" label={"@" + name()} onPress={() => mention(name())} />}
        </Each>
      </If>
      <View class="flex-row flex-wrap justify-end gap-2">
        <If when={p.thread && p.comments.length > 0}>
          <Chip icon={p.thread?.resolved ? "rotate-ccw" : "circle-check"}
            label={p.thread?.resolved ? p.thread.reopen : p.thread?.resolve ?? ""}
            onPress={() => p.thread?.onChange(!p.thread.resolved)} />
        </If>
        <If when={!p.thread?.resolved}>
          <Chip active icon="send" label={p.sendLabel} disabled={!draft().trim()} onPress={send} />
        </If>
      </View>
    </View>
  );
}

export interface NotificationItem extends Option {
  read: boolean;
  time?: string;
  tone?: "ok" | "warn" | "bad" | "accent" | "neutral";
  actions?: readonly Action[];
}
const tones = {
  ok: "text-success", warn: "text-warning", bad: "text-destructive",
  accent: "text-primary", neutral: "text-muted-foreground",
};

export function Notifications(p: {
  items: readonly NotificationItem[]; unreadLabel: string; markLabel: string;
  onOpen: (id: string) => void; onMarkAll: () => void;
  empty?: string;
  toggle?: { markRead: string; markUnread: string; onChange: (id: string, read: boolean) => void };
}) {
  const unread = signal(false);
  const pending = () => p.items.filter(n => !n.read);
  const rows = () => unread() ? pending() : p.items;
  return (
    <View class="gap-3">
      <View class="flex-row flex-wrap gap-2">
        <Chip label={p.unreadLabel + " · " + pending().length} active={unread()} onPress={() => unread.set(!unread())} />
        <Chip icon="check-check" quiet label={p.markLabel} disabled={!pending().length} onPress={p.onMarkAll} />
      </View>
      <If when={!rows().length && p.empty}><Row icon="inbox" title={p.empty!} /></If>
      <Each of={rows()} key={n => n.id}>
        {n => <View class="gap-2 border-t border-border pt-2">
          <View class="flex-row items-center gap-2">
            <Button accessibilityLabel={n().label} class="min-h-11 flex-1 flex-row items-center gap-3 rounded-lg p-2 hover:bg-muted focus-visible:ring-2"
              onPress={() => p.onOpen(n().id)} disabled={n().disabled}>
              <Icon name={n().icon ?? "bell"} class={tones[n().tone ?? "neutral"]} />
              <View class="flex-1 gap-1">
                <Text class={n().read ? "text-sm text-muted-foreground" : "text-sm font-semibold text-foreground"}>{n().label}</Text>
                <If when={n().detail}>{detail => <Text class="text-xs text-muted-foreground">{detail()}</Text>}</If>
                <If when={n().time}>{time => <Text class="text-xs text-muted-foreground">{time()}</Text>}</If>
              </View>
              <If when={!n().read}><View class="size-2 rounded-full bg-primary" /></If>
            </Button>
            <If when={p.toggle}>{toggle =>
              <IconButton label={n().read ? toggle().markUnread : toggle().markRead}
                icon={n().read ? "circle-dot" : "check"} disabled={n().disabled}
                onPress={() => toggle().onChange(n().id, !n().read)} />
            }</If>
          </View>
          <If when={n().actions}>{actions => <Actions actions={actions()} />}</If>
        </View>}
      </Each>
    </View>
  );
}
