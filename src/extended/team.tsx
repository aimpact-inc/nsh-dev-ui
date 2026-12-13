import { signal, View } from "nsh";
import { Button } from "nsh/base";
import { Text, Input } from "nsh-design/typography";
import { Icon, type IconName } from "nsh-design/icons";
import { Row, Chip, type Option } from "../parts.tsx";
import { Badge, Buttons, type ButtonAction } from "./controls.tsx";

export interface Ticket extends Option {
  from: string; question: string; reply?: string; priority?: string; assignee?: string; waiting?: string; done: boolean;
}
export function TicketList(p: {
  tickets: readonly Ticket[]; onSend: (ticket: Ticket, text: string) => Promise<void> | void;
  labels: { open: string; done: string; reply: string; send: string; empty: string };
}) {
  const closed = signal(false);
  const open = signal("");
  const drafts = signal<Record<string, string>>({});
  const rows = () => p.tickets.filter(t => t.done === closed());
  return (
    <View class="gap-2">
      <View class="flex-row gap-2">
        <Chip label={p.labels.open} active={!closed()} onPress={() => closed.set(false)} />
        <Chip label={p.labels.done} active={closed()} onPress={() => closed.set(true)} />
      </View>
      <If when={!rows().length}><Text class="text-sm text-muted-foreground">{p.labels.empty}</Text></If>
      <Each of={rows()} key={t => t.id}>{ticket => {
        const text = () => drafts()[ticket().id] ?? ticket().reply ?? "";
        const pending = signal(false);
        async function send() {
          const item = ticket();
          if (!text().trim() || pending() || item.done || item.disabled) return;
          pending.set(true);
          try {
            await p.onSend(item, text().trim());
            const next = {...drafts()}; delete next[item.id]; drafts.set(next);
          } finally { pending.set(false); }
        }
        return (
          <View class="gap-2 border-t border-border py-2">
            <Button expanded={open() === ticket().id} accessibilityLabel={ticket().label}
              class="min-h-11 flex-row items-center gap-2 rounded-lg p-2 hover:bg-muted focus-visible:ring-2"
              onPress={() => open.set(open() === ticket().id ? "" : ticket().id)}>
              <Icon name={ticket().done ? "circle-check" : "inbox"} class="text-muted-foreground" />
              <View class="flex-1 gap-1">
                <Text class="text-sm font-medium text-foreground">{ticket().label}</Text>
                <Text class="text-xs text-muted-foreground">{[ticket().from, ticket().assignee, ticket().waiting].filter(Boolean).join(" · ")}</Text>
              </View>
              <If when={ticket().priority}><Badge tone="warning" label={ticket().priority!} /></If>
            </Button>
            <If when={open() === ticket().id}>
              <Text class="text-sm leading-5 text-foreground">{ticket().question}</Text>
              <If when={!ticket().done} else={<Text class="text-sm text-muted-foreground">{ticket().reply}</Text>}>
                <Input class="min-h-16 rounded-lg border border-border p-3 text-sm text-foreground"
                  multiline value={text()} placeholder={p.labels.reply} accessibilityLabel={p.labels.reply}
                  disabled={pending() || ticket().disabled} onChange={e => drafts.set({...drafts(), [ticket().id]: e.value})} />
                <Buttons actions={[{ id: ticket().id, label: p.labels.send, variant: "primary", icon: "send",
                  disabled: !text().trim() || ticket().disabled, run: send }]} />
              </If>
            </If>
          </View>
        );
      }}</Each>
    </View>
  );
}

export function InviteToCollaborate(p: {
  title: string; members: readonly (Option & {role: string; pending?: string})[];
  roles: readonly Option[]; role: string; onRole: (id: string) => void;
  suggestions?: readonly string[]; onSend: (emails: string[], role: string) => void | Promise<void>; copy?: ButtonAction;
  labels: { placeholder: string; invalid: string; remove: string; add: string; send: string; duplicate: string };
  validate?: (email: string) => boolean;
}) {
  const value = signal("");
  const emails = signal<string[]>([]);
  const pending = signal(false);
  const error = signal("");
  function add(input: string) {
    const next = [...emails()];
    for (const email of input.split(/[\s,;]+/).filter(Boolean)) {
      if (!(p.validate?.(email) ?? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
        error.set(p.labels.invalid); return;
      }
      if (next.some(e => e.toLowerCase() === email.toLowerCase()) ||
          p.members.some(m => m.id.toLowerCase() === email.toLowerCase())) {
        error.set(p.labels.duplicate); return;
      }
      next.push(email);
    }
    emails.set(next); error.set(""); value.set("");
  }
  async function send() {
    if (value().trim()) add(value());
    if (error() || !emails().length || pending()) return;
    pending.set(true);
    try { await p.onSend([...emails()], p.role); emails.set([]); }
    finally { pending.set(false); }
  }
  return (
    <View class="gap-3">
      <Row title={p.title} icon="users-round"><If when={p.copy}>{copy => <Buttons actions={[copy()]} />}</If></Row>
      <View class="flex-row flex-wrap items-center gap-2">
        <Input class="h-11 min-w-36 flex-1 rounded-lg bg-muted px-3 text-sm text-foreground" value={value()}
          placeholder={p.labels.placeholder} accessibilityLabel={p.labels.placeholder} disabled={pending()}
          onChange={e => { value.set(e.value); error.set(""); }} onSubmit={() => add(value())} />
        <Chip icon="plus" label={p.labels.add} disabled={pending() || !value().trim()} onPress={() => add(value())} />
      </View>
      <If when={error()}><Text role="alert" class="text-sm text-destructive">{error()}</Text></If>
      <If when={value().trim()}>
        <Each of={(p.suggestions ?? []).filter(e => e.toLowerCase().includes(value().trim().toLowerCase()))}>
          {email => <Chip quiet label={email()} disabled={pending()} onPress={() => add(email())} />}
        </Each>
      </If>
      <View class="flex-row flex-wrap gap-2">
        <Each of={emails()} key={e => e}>{email =>
          <Badge tone="accent" label={email()} remove={pending() ? undefined : {label: p.labels.remove + " " + email(),
            run: () => { emails.set(emails().filter(e => e !== email())); error.set(""); }}} />}</Each>
      </View>
      <View class="flex-row flex-wrap items-center gap-2">
        <Each of={p.roles} key={r => r.id}>{r =>
          <Chip label={r().label} active={r().id === p.role} disabled={pending() || r().disabled} onPress={() => p.onRole(r().id)} />}</Each>
      </View>
      <Buttons actions={[{id: "invite", label: p.labels.send, icon: "send", variant: "primary",
        disabled: (!emails().length && !value().trim()) || !p.roles.some(r => r.id === p.role && !r.disabled), run: send}]} />
      <Each of={p.members} key={m => m.id}>{m =>
        <Row title={m().label} detail={m().detail} icon="user-round">
          <If when={m().pending}><Badge label={m().pending!} tone="warning" /></If>
          <Text class="text-sm text-muted-foreground">{m().role}</Text>
        </Row>}
      </Each>
    </View>
  );
}

export interface Reaction extends Option { icon: IconName; count: number; mine: boolean; people?: readonly string[] }
export function Reactions(p: {
  author?: string; text?: string; time?: string; add: string; items: readonly Reaction[];
  onChange: (items: Reaction[]) => void;
}) {
  const adding = signal(false);
  const active = signal("");
  function toggle(item: Reaction) {
    p.onChange(p.items.map(r => r.id !== item.id ? r :
      {...r, mine: !r.mine, count: Math.max(0, r.count + (r.mine ? -1 : 1))}));
    adding.set(false); active.set(item.id);
  }
  return (
    <View class="gap-2">
      <If when={p.author}><Row title={p.author!} detail={p.time} /></If>
      <If when={p.text}><Text class="text-sm leading-5 text-foreground">{p.text}</Text></If>
      <View class="flex-row flex-wrap gap-2">
        <Each of={p.items.filter(r => r.count || adding())} key={r => r.id}>{r =>
          <Button selected={r().mine} disabled={r().disabled} accessibilityLabel={r().label + " " + r().count}
            class="min-h-10 flex-row items-center gap-2 rounded-full bg-muted px-3 hover:opacity-80 selected:bg-primary/10 focus-visible:ring-2"
            onPress={() => toggle(r())}>
            <Icon name={r().icon} size={17} class={r().mine ? "text-primary" : "text-muted-foreground"} />
            <Text class="text-sm font-medium tabular-nums text-foreground">{r().count}</Text>
          </Button>}
        </Each>
        <Chip icon="plus" label={p.add} expanded={adding()} quiet onPress={() => adding.set(!adding())} />
      </View>
      <Text class="text-xs text-muted-foreground">{p.items.find(r => r.id === active())?.people?.join(", ")}</Text>
    </View>
  );
}
