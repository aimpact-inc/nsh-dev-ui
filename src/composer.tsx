import { signal, View, type JSX, type ViewProps } from "nsh";
import { ComposerCore } from "dev-ui/native";
import { Button } from "nsh/base";
import { Tooltip } from "nsh-design";
import { Text, Input } from "nsh-design/typography";
import { Icon } from "nsh-design/icons";
import { Actions, Chip, IconButton, Meter, Row, type Action, type Option } from "./parts.tsx";

export interface ModelChoice extends Option {
  status?: "checking" | "busy" | "ready";
  statusText?: string;
  /** E.g. speed, quality and cost. Each score uses a five point scale. */
  metrics?: readonly { label: string; score: number; detail?: string }[];
}

export interface ChoiceList {
  label: string;
  choices: readonly Option[];
  value: string;
  onChange: (id: string) => void;
}

function Choices(p: ChoiceList) {
  return (
    <View role="radiogroup" accessibilityLabel={p.label} class="flex-row flex-wrap gap-2">
      <Each of={p.choices} key={choice => choice.id}>
        {c => <Chip label={c().label} icon={c().icon} detail={c().detail} active={c().id === p.value}
          disabled={c().disabled} onPress={() => p.onChange(c().id)} />}
      </Each>
    </View>
  );
}

export function ModelPicker(p: {
  models: readonly ModelChoice[]; value: string; onChange: (id: string) => void;
  effort?: ChoiceList; note?: string;
}) {
  return (
    <View class="gap-3">
      <Each of={p.models} key={model => model.id}>
        {m => {
          const selected = () => p.value === m().id;
          return (
            <Button selected={selected()} disabled={m().disabled} accessibilityLabel={m().label}
              class="gap-3 rounded-xl border border-border p-3 hover:bg-muted selected:border-primary selected:bg-primary/5 focus-visible:ring-2 disabled:opacity-50"
              onPress={() => p.onChange(m().id)}>
              <Row icon={m().icon ?? "brain-circuit"} title={m().label}
                detail={m().status && m().status !== "ready" ? m().statusText ?? m().detail : m().detail}>
                <Icon name={m().status === "checking" ? "loader-circle" : m().status === "busy" ? "clock" : selected() ? "circle-check" : "circle"}
                  class={m().status === "busy" ? "text-warning" : selected() ? "text-primary" : "text-muted-foreground"} />
              </Row>
              <If when={m().metrics?.length}>
                <View class="flex-row flex-wrap gap-4">
                  <Each of={m().metrics ?? []} key={metric => metric.label}>
                    {metric => <Tooltip content={metric().detail ?? metric().label} class="min-w-16 flex-1">
                      <View class="gap-1">
                        <View class="flex-row justify-between gap-1">
                          <Text class="text-xs text-muted-foreground">{metric().label}</Text>
                          <Text class="text-xs tabular-nums text-foreground">{metric().score} / 5</Text>
                        </View>
                        <Meter value={metric().score * 20} label={metric().label} />
                      </View>
                    </Tooltip>}
                  </Each>
                </View>
              </If>
            </Button>
          );
        }}
      </Each>
      <If when={p.effort}>{e => <View class="gap-2">
        <Text class="text-sm font-medium text-foreground">{e().label}</Text>
        <Choices label={e().label} choices={e().choices} value={e().value} onChange={e().onChange} />
      </View>}</If>
      <If when={p.note}>{note => <Row title={note()} icon="circle-check" iconClass="text-success" />}</If>
    </View>
  );
}

export interface Upload extends Option {
  percent: number;
  size?: string;
  reading?: string;
  error?: string;
}
export interface TrayProps {
  files: readonly Upload[];
  onDrop?: ViewProps["onFileDrop"];
  onRemove: (id: string) => void;
  onRetry?: (id: string) => void;
  removeLabel: string;
  retryLabel: string;
  emptyLabel: string;
  add?: Action;
  summary?: (ready: number, total: number) => string;
}

function ready(file: Upload) {
  return ComposerCore.attachmentReady(file.percent, !!file.reading, !!file.error);
}

export function AttachmentTray(p: TrayProps) {
  return (
    <View onFileDrop={p.onDrop} class="gap-2 rounded-lg border border-border p-3">
      <If when={!p.files.length}>
        <Row title={p.emptyLabel} icon="paperclip" />
      </If>
      <Each of={p.files} key={f => f.id}>
        {f => <View class="gap-2">
          <Row title={f().label} icon={f().error ? "circle-alert" : ready(f()) ? "file-check" : f().reading ? "loader-circle" : "file"}
            iconClass={f().error ? "text-destructive" : ready(f()) ? "text-success" : "text-primary"}
            detail={[f().size, f().error || f().reading || f().detail,
              ready(f()) || f().error || f().reading ? "" : Math.floor(f().percent) + "%"].filter(Boolean).join(" · ")}>
            <If when={f().error && p.onRetry}>
              <Chip icon="rotate-ccw" label={p.retryLabel} onPress={() => p.onRetry?.(f().id)} />
            </If>
            <Chip quiet icon="x" label={p.removeLabel} onPress={() => p.onRemove(f().id)} />
          </Row>
          <If when={!ready(f()) && !f().error && !f().reading}>
            <Meter label={f().label} value={f().percent} />
          </If>
        </View>}
      </Each>
      <If when={p.summary}>{summary =>
        <Text class="text-xs text-muted-foreground">{summary()(p.files.filter(ready).length, p.files.length)}</Text>
      }</If>
      <If when={p.add}>{a => <Actions actions={[a()]} />}</If>
    </View>
  );
}

export interface Dictation {
  startLabel: string;
  listeningLabel: string;
  cancelLabel: string;
  doneLabel: string;
  onStart: () => void;
  onFinish: (keep: boolean) => void;
}

/** The host supplies transcripts through text and owns transfer and execution. */
export function Composer(p: {
  text: string; placeholder: string; onChange: (text: string) => void;
  onSend: (text: string, files: readonly Upload[]) => void; onStop: () => void; running: boolean; blocked?: boolean;
  sendLabel: string; stopLabel: string; tools?: readonly Action[]; children?: JSX.Element;
  attachments?: TrayProps; contexts?: ChoiceList; modes?: ChoiceList; dictation?: Dictation;
}) {
  const beforeDictation = signal<string | null>(null);
  const listening = () => beforeDictation() !== null && !!p.dictation;
  const files = () => p.attachments?.files ?? [];
  const canSend = (text: string) => ComposerCore.canSend(!!text.trim(), files().every(ready), p.running, !!p.blocked, listening());
  const canStop = () => ComposerCore.canStop(p.running, !!p.blocked, listening());
  function submit(text: string) {
    if (canSend(text)) p.onSend(text.trim(), files());
  }
  function finish(keep: boolean) {
    const before = beforeDictation();
    beforeDictation.set(null);
    p.dictation?.onFinish(keep);
    if (!keep && before !== null) p.onChange(before);
  }
  return (
    <View class="gap-3 rounded-xl border border-border bg-card p-3 focus-within:border-primary">
      {p.children}
      <If when={p.attachments}>{tray => <AttachmentTray files={tray().files} onDrop={tray().onDrop}
        onRemove={tray().onRemove} onRetry={tray().onRetry} removeLabel={tray().removeLabel}
        retryLabel={tray().retryLabel} emptyLabel={tray().emptyLabel} add={tray().add} summary={tray().summary} />}</If>
      <Input multiline submitBehavior="submit" returnKeyType="send" onSubmit={e => submit(e.text)}
        class="min-h-16 max-h-40 text-sm leading-5 text-foreground" value={p.text} placeholder={p.placeholder}
        accessibilityLabel={p.placeholder} onChange={e => p.onChange(e.value)} />
      <If when={p.contexts}>{choices => <Choices label={choices().label} choices={choices().choices} value={choices().value} onChange={choices().onChange} />}</If>
      <View class="flex-row flex-wrap items-center gap-2">
        <If when={p.modes}>{choices => <Choices label={choices().label} choices={choices().choices} value={choices().value} onChange={choices().onChange} />}</If>
        <If when={p.tools?.length}><Actions actions={p.tools ?? []} /></If>
        <View class="flex-1" />
        <If when={p.dictation}>{d =>
          <If when={listening()} else={
            <IconButton label={d().startLabel} icon="mic" disabled={p.running}
              onPress={() => { beforeDictation.set(p.text); d().onStart(); }} />
          }>
            <Row icon="audio-lines" iconClass="text-destructive" title={d().listeningLabel}>
              <Chip label={d().cancelLabel} onPress={() => finish(false)} />
              <Chip label={d().doneLabel} onPress={() => finish(true)} />
            </Row>
          </If>
        }</If>
        <If when={!listening()}>
          <Chip active icon={p.running ? "square" : "arrow-up"} label={p.running ? p.stopLabel : p.sendLabel}
            disabled={p.running ? !canStop() : !canSend(p.text)} onPress={() => { if (p.running) { if (canStop()) p.onStop(); } else submit(p.text); }} />
        </If>
      </View>
    </View>
  );
}
