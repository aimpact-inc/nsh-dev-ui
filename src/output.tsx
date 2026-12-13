import { signal, View } from "nsh";
import { Button } from "nsh/base";
import { Text } from "nsh-design/typography";
import { LiveAnswer } from "./content.tsx";
import { StatusPill, type Status } from "./activity.tsx";
import { SourceStack, type Citation } from "./sources.tsx";
import { Actions, Chip, Row, type Action, type Option } from "./parts.tsx";

export interface Query extends Option {
  results: readonly Citation[];
  status?: Status;
}
export function WebSearch(p: {
  queries: readonly Query[]; answer: string;
  title?: string; empty?: string; sources?: readonly Citation[]; sourceLabel?: string;
  streaming?: boolean;
}) {
  const open = signal(true);
  return (
    <View class="gap-3">
      <If when={p.title}>{title =>
        <Button expanded={open()} accessibilityLabel={title()} onPress={() => open.set(!open())}>
          <Row icon="search" title={title()} detail={p.queries.map(q => q.label).join(" · ")} />
        </Button>
      }</If>
      <If when={open()}>
        <Each of={p.queries} key={q => q.id}>
          {q => <View class="gap-2">
            <If when={q().detail || q().status}>
              <Row icon={q().icon ?? "search"} title={q().label} detail={q().detail}>
                <If when={q().status}>{status => <StatusPill state={status().state} label={status().label} icon={status().icon} meta={status().meta} />}</If>
              </Row>
            </If>
            <If when={q().results.length} else={<Text class="text-sm text-warning">{q().label} · {p.empty ?? "0"}</Text>}>
              <SourceStack label={q().label} sources={q().results} />
            </If>
          </View>}
        </Each>
      </If>
      <LiveAnswer markdown={p.answer} streaming={!!p.streaming}
        references={p.sources ? { label: p.sourceLabel ?? p.title ?? "", sources: p.sources } : undefined} />
    </View>
  );
}

export interface CommandOutput {
  id: string;
  command: string;
  status: Status;
  lines: readonly (string | { text: string; tone: "ok" | "warning" | "error" })[];
  exitCode?: number;
  actions?: readonly Action[];
}
export type TerminalEntry = CommandOutput | { id: string; kind: "note" | "edit"; label: string; detail?: string };

export function TerminalStream(p: {
  cwd: string; entries: readonly TerminalEntry[]; tail?: number; moreLabel: string;
  lessLabel?: string; status?: Status; controls?: readonly Action[];
}) {
  function Command(q: { entry: CommandOutput }) {
    const full = signal(false);
    const tail = () => Math.max(1, Math.floor(p.tail ?? 4));
    const hidden = () => Math.max(0, q.entry.lines.length - tail());
    const lines = () => full() ? q.entry.lines : q.entry.lines.slice(-tail());
    return (
      <View class="gap-2">
        <View class="flex-row flex-wrap items-center gap-2">
          <Text class="min-w-32 flex-1 font-mono text-sm font-semibold text-foreground">{"$ " + q.entry.command}</Text>
          <StatusPill state={q.entry.status.state} label={q.entry.status.label} icon={q.entry.status.icon} meta={q.entry.exitCode === undefined ? q.entry.status.meta : String(q.entry.exitCode)} />
        </View>
        <If when={hidden()}>
          <Chip label={full() && p.lessLabel ? p.lessLabel : p.moreLabel + " · " + hidden()} expanded={full()}
            icon={full() ? "chevron-up" : "chevron-down"} onPress={() => full.set(!full())} />
        </If>
        <View class="gap-1">
          <Each of={lines()}>
            {line => {
              const text = () => { const l = line(); return typeof l === "string" ? l : l.text; };
              const tone = () => { const l = line(); return typeof l === "string" ? "" : l.tone; };
              return (
                <Text class={"font-mono text-xs leading-5 " + (tone() === "ok" ? "text-success" :
                  tone() === "error" ? "text-destructive" : tone() === "warning" ? "text-warning" : "text-foreground")}>
                  {text()}
                </Text>
              );
            }}
          </Each>
        </View>
        <If when={q.entry.actions}>{actions => <Actions actions={actions()} />}</If>
      </View>
    );
  }
  return (
    <View class="gap-3 rounded-lg bg-muted p-3">
      <Row title={p.cwd} icon="square-terminal">
        <If when={p.status}>{status => <StatusPill state={status().state} label={status().label} icon={status().icon} meta={status().meta} />}</If>
        <If when={p.controls}>{controls => <Actions actions={controls()} />}</If>
      </Row>
      <Each of={p.entries} key={e => e.id}>
        {entry => {
          const command = () => { const e = entry(); return "command" in e ? e : null; };
          const annotation = () => { const e = entry(); return "kind" in e ? e : null; };
          return (
            <If when={command()} else={
              <Row title={annotation()?.label ?? ""} detail={annotation()?.detail}
                icon={annotation()?.kind === "edit" ? "file-diff" : "bot"} />
            }>
              {cmd => <Command entry={cmd()} />}
            </If>
          );
        }}
      </Each>
    </View>
  );
}
