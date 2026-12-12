import { Text, Input } from "./typography.tsx";
import { signal, View, type JSX, type ViewProps } from "nsh";
import { HoverCard, Sheet } from "nsh/base";
import { Actions, Chip, IconButton, Meter, Row, type Action, type Option } from "./parts.tsx";

export function AnswerActionBar(p: { actions: readonly Action[] }) {
  return <Actions actions={p.actions} />;
}

export function ResponseVersions(p: {
  previousLabel?: string; nextLabel?: string;
  index: number; count: number; onChange: (index: number) => void; regenerate: Action;
}) {
  return (
    <View class="flex-row flex-wrap items-center gap-2">
      <IconButton compact icon="chevron-left" label={p.previousLabel ?? "Previous response"} disabled={p.index <= 0} onPress={() => p.onChange(p.index - 1)} />
      <Text class="text-sm tabular-nums text-muted-foreground">{p.count ? p.index + 1 : 0} / {p.count}</Text>
      <IconButton compact icon="chevron-right" label={p.nextLabel ?? "Next response"} disabled={p.index + 1 >= p.count} onPress={() => p.onChange(p.index + 1)} />
      <Actions actions={[p.regenerate]} />
    </View>
  );
}

export function ModelPicker(p: {
  models: readonly Option[]; value: string; onChange: (id: string) => void;
  effort?: { choices: readonly Option[]; value: string; onChange: (id: string) => void };
}) {
  return (
    <View class="gap-3">
      <View class="flex-row flex-wrap gap-2">
        <Each of={p.models} key={m => m.id}>
          {m => <Chip label={m().label} icon={m().icon} detail={m().detail} disabled={m().disabled}
            active={p.value === m().id} onPress={() => p.onChange(m().id)} />}
        </Each>
      </View>
      <If when={p.effort}>{e =>
        <View class="flex-row flex-wrap gap-2">
          <Each of={e().choices} key={c => c.id}>
            {c => <Chip label={c().label} active={e().value === c().id} disabled={c().disabled} onPress={() => e().onChange(c().id)} />}
          </Each>
        </View>
      }</If>
    </View>
  );
}

export interface Upload extends Option {
  percent: number;
  error?: string;
}
export function AttachmentTray(p: {
  files: readonly Upload[]; onDrop?: ViewProps["onFileDrop"]; onRemove: (id: string) => void;
  onRetry?: (id: string) => void; removeLabel: string; retryLabel: string; emptyLabel: string;
}) {
  return (
    <View onFileDrop={p.onDrop} class="gap-2 rounded-lg border border-border p-3">
      <If when={!p.files.length}><Text class="text-sm text-muted-foreground">{p.emptyLabel}</Text></If>
      <Each of={p.files} key={f => f.id}>
        {f => <View class="gap-1">
          <Row title={f().label} detail={f().error ?? f().detail}>
            <If when={f().error && p.onRetry}><Chip label={p.retryLabel} onPress={() => p.onRetry?.(f().id)} /></If>
            <Chip label={p.removeLabel} onPress={() => p.onRemove(f().id)} />
          </Row>
          <Meter label={f().label} value={f().percent} />
        </View>}
      </Each>
    </View>
  );
}

/** The host handles attachments, dictation, model selection and dispatch. */
export function Composer(p: {
  text: string; placeholder: string; onChange: (text: string) => void;
  onSend: (text: string) => void; onStop: () => void; running: boolean; blocked?: boolean;
  sendLabel: string; stopLabel: string; tools?: readonly Action[]; children?: JSX.Element;
}) {
  const disabled = () => !p.running && (p.blocked || !p.text.trim());
  function submit() {
    if (p.running) p.onStop();
    else if (!disabled()) p.onSend(p.text.trim());
  }
  return (
    <View class="gap-3 rounded-xl border border-border bg-card p-3">
      {p.children}
      <Input multiline class="min-h-20 text-sm text-foreground" value={p.text} placeholder={p.placeholder}
        accessibilityLabel={p.placeholder} onChange={e => p.onChange(e.value)} />
      <View class="flex-row flex-wrap items-center justify-between gap-2">
        <Actions actions={p.tools ?? []} />
        <Chip active icon={p.running ? "square" : "arrow-up"} label={p.running ? p.stopLabel : p.sendLabel} disabled={disabled()} onPress={submit} />
      </View>
    </View>
  );
}

export function FeedbackSheet(p: {
  open: boolean; title: string; placeholder: string; choices: readonly Option[]; submitLabel: string;
  onClose: () => void; onSubmit: (rating: string, note: string) => void;
}) {
  const rating = signal("");
  const note = signal("");
  function close() {
    rating.set("");
    note.set("");
    p.onClose();
  }
  return (
    <Sheet open={p.open} side="bottom" onOpenChange={e => { if (!e.open) close(); }}
      accessibilityLabel={p.title} popupClass="gap-4 rounded-t-xl bg-card p-5" backdropClass="bg-black/30">
      <Text class="text-lg font-semibold text-foreground">{p.title}</Text>
      <ModelPicker models={p.choices} value={rating()} onChange={v => rating.set(v)} />
      <Input multiline value={note()} onChange={e => note.set(e.value)} placeholder={p.placeholder}
        class="min-h-20 rounded-lg bg-muted p-3 text-sm text-foreground" />
      <Chip active label={p.submitLabel} disabled={!rating()} onPress={() => { p.onSubmit(rating(), note()); close(); }} />
    </Sheet>
  );
}

export interface Citation extends Option {
  quote: string;
  onOpen?: () => void;
}
export function CitationHoverCard(p: { source: Citation; children?: JSX.Element }) {
  return (
    <HoverCard popupClass="w-64 gap-2 rounded-xl border border-border bg-card p-3 shadow-lg"
      trigger={<View>{p.children ?? <Text class="text-sm text-primary">{p.source.label}</Text>}</View>}>
      <Row title={p.source.label} detail={p.source.detail} />
      <Text class="text-sm text-foreground">{p.source.quote}</Text>
      <If when={p.source.onOpen}><Chip label={p.source.label} onPress={() => p.source.onOpen?.()} /></If>
    </HoverCard>
  );
}

export function SourceStack(p: { label: string; sources: readonly Citation[] }) {
  const open = signal(false);
  return (
    <View class="gap-2">
      <Chip expanded={open()} label={p.label + " · " + p.sources.length} onPress={() => open.set(!open())} />
      <If when={open()}>
        <Each of={p.sources} key={s => s.id}>
          {s => <Row title={s().quote} detail={s().detail}>
            <Chip label={s().label} disabled={!s().onOpen} onPress={() => s().onOpen?.()} />
          </Row>}
        </Each>
      </If>
    </View>
  );
}
