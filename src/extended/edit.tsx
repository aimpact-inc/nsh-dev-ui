import { cleanup, effect, signal, View } from "nsh";
import { Button, RichEditor, type RichCommand, type RichEditorSession } from "nsh/base";
import { Text, Input, fonts as devFonts } from "nsh-design/typography";
import { Icon, type IconName } from "nsh-design/icons";
import { Chip, IconButton, Row, type Option } from "../parts.tsx";
import { Badge, Buttons, type ButtonAction } from "./controls.tsx";

export * from "./media.tsx";

export interface CodeFile extends Option {
  lines: readonly { code: string; changed?: boolean; note?: string }[];
}
export function CodeViewer(p: {
  files: readonly CodeFile[]; unchanged?: string; lineLabel: string;
  copy?: {label: string; copied: string; run: (text: string) => Promise<void> | void};
  onSelect?: (file: string, line: number) => void;
}) {
  const choice = signal("");
  const file = () => p.files.find(f => f.id === choice()) ?? p.files[0];
  const index = signal(0);
  const copied = signal("");
  function choose(id: string, line: number) {
    choice.set(id); index.set(line);
    p.onSelect?.(id, line + 1);
  }
  async function copy() {
    const data = file();
    if (!data || !p.copy) return;
    await p.copy.run(data.lines.map(l => l.code).join("\n"));
    copied.set(data.id);
  }
  return (
    <View class="gap-2">
      <View class="flex-row flex-wrap items-center gap-1">
        <Each of={p.files} key={f => f.id}>{f =>
          <Chip label={f().label} icon="file-code" active={file()?.id === f().id} onPress={() => choose(f().id, 0)} />}</Each>
        <If when={p.copy && file()}><Buttons actions={[{id: "copy", label: p.copy!.label, icon: "copy",
          done: copied() === file()?.id ? p.copy!.copied : undefined, run: copy}]} /></If>
      </View>
      <If when={file()}>{f =>
        <View class="gap-2">
          <View class="rounded-lg bg-muted py-2">
            <Each of={f().lines}>{(line, i) =>
              <Button selected={i() === index()} accessibilityLabel={p.lineLabel + " " + (i() + 1) + " " + line().code}
                class="min-h-9 flex-row items-start gap-2 px-2 py-2 hover:bg-card selected:bg-primary/10 focus-visible:ring-2"
                onPress={() => choose(f().id, i())}>
                <Text class="w-7 text-right font-mono text-xs text-muted-foreground">{i() + 1}</Text>
                <View class="w-4"><If when={line().changed}><Icon name="plus" size={14} class="text-success" /></If></View>
                <Text class="flex-1 font-mono text-xs leading-4 text-foreground">{line().code}</Text>
              </Button>}
            </Each>
          </View>
          <If when={f().lines[index()]}>{l =>
            <Row title={p.lineLabel + " " + (index() + 1)} detail={l().note ?? p.unchanged} icon="message-circle" />}</If>
        </View>}
      </If>
    </View>
  );
}

export interface Draft { subject: string; body: string; delivery: string }
export function DraftReview(p: {
  title: string; to: readonly string[]; value: Draft; onChange: (draft: Draft) => void;
  attachments?: readonly (Option & {loading?: boolean})[]; warning?: string; delivery: readonly Option[];
  send: ButtonAction; discard?: ButtonAction; sent?: {label: string; undo?: ButtonAction};
  labels: {subject: string; body: string};
}) {
  const busy = signal(false);
  function update(part: Partial<Draft>) { p.onChange({...p.value, ...part}); }
  async function send() {
    if (busy()) return;
    busy.set(true);
    try { await p.send.run(); } finally { busy.set(false); }
  }
  return (
    <View class="gap-3">
      <Row title={p.title} detail={p.to.join(", ")} icon="mail" />
      <If when={p.sent} else={
        <View class="gap-3">
          <Input value={p.value.subject} disabled={busy()} accessibilityLabel={p.labels.subject} placeholder={p.labels.subject}
            onChange={e => update({subject: e.value})} class="h-11 rounded-lg border border-border px-3 text-sm font-medium text-foreground" />
          <Input value={p.value.body} disabled={busy()} multiline accessibilityLabel={p.labels.body} placeholder={p.labels.body}
            onChange={e => update({body: e.value})} class="min-h-24 rounded-lg border border-border p-3 text-sm text-foreground" />
          <Each of={p.attachments ?? []} key={f => f.id}>
            {f => <Row icon={f().loading ? "loader-circle" : "paperclip"} title={f().label} detail={f().detail} />}</Each>
          <If when={p.warning}><Row title={p.warning!} icon="triangle-alert" iconClass="text-warning" /></If>
          <View class="flex-row flex-wrap gap-2">
            <Each of={p.delivery} key={v => v.id}>{v =>
              <Chip label={v().label} detail={v().detail} active={p.value.delivery === v().id} disabled={busy() || v().disabled}
                onPress={() => update({delivery: v().id})} />}</Each>
          </View>
          <Buttons actions={[{...p.send, run: send, disabled: p.send.disabled || !p.to.length || !p.value.subject.trim() ||
            !p.value.body.trim() || p.attachments?.some(f => !!f.loading) || !p.delivery.some(d => d.id === p.value.delivery && !d.disabled)},
            ...(p.discard ? [{...p.discard, disabled: busy() || p.discard.disabled}] : [])]} />
        </View>}>
        {sent => <Row title={sent().label} icon="circle-check"><If when={sent().undo}>{u => <Buttons actions={[u()]} />}</If></Row>}
      </If>
    </View>
  );
}

export function ProposalCard(p: {
  title: string; from: string; options: readonly (Option & {confidence?: string})[];
  value: string; onChange: (id: string) => void; accept: ButtonAction; dismiss: ButtonAction;
  decision?: {label: string; undo: ButtonAction};
}) {
  const selected = () => p.options.find(o => o.id === p.value);
  return (
    <View class="gap-3">
      <Row title={p.title} detail={p.from} icon="arrow-left-right" />
      <If when={p.decision} else={
        <View class="gap-3">
          <If when={selected()}>{o =>
            <Row title={o().label} detail={o().detail}>
              <If when={o().confidence}><Badge tone="accent" label={o().confidence!} /></If>
            </Row>}
          </If>
          <If when={p.options.length > 1 || !selected()}>
            <View class="flex-row flex-wrap gap-2">
              <Each of={p.options} key={o => o.id}>{o => <Chip label={o().label} active={p.value === o().id}
                disabled={o().disabled} onPress={() => p.onChange(o().id)} />}</Each>
            </View>
          </If>
          <Buttons actions={[{...p.accept, disabled: p.accept.disabled || !selected() || selected()?.disabled}, p.dismiss]} />
        </View>}>
        {d => <Row title={d().label}><Buttons actions={[d().undo]} /></Row>}
      </If>
    </View>
  );
}

export interface RewriteChoice extends Option {
  rewrite: (text: string) => string | Promise<string>;
}
export function RewriteToolbar(p: {
  sentences: readonly string[]; actions: readonly RewriteChoice[];
  onChange: (sentences: string[]) => void; labels: { accept: string; reject: string; undo: string };
}) {
  const index = signal(0);
  const preview = signal<{before: string; after: string; index: number} | null>(null);
  const previous = signal<{before: string; after: string; index: number} | null>(null);
  const busy = signal(false);
  async function rewrite(option: RewriteChoice) {
    const i = index(), text = p.sentences[i];
    if (busy() || text === undefined) return;
    busy.set(true);
    try {
      const after = await option.rewrite(text);
      if (p.sentences[i] === text && i === index()) preview.set({index: i, before: text, after});
    } finally { busy.set(false); }
  }
  function apply(undo: boolean) {
    const edit = undo ? previous() : preview();
    if (!edit || p.sentences[edit.index] !== (undo ? edit.after : edit.before)) return;
    p.onChange(p.sentences.map((s, i) => i === edit.index ? undo ? edit.before : edit.after : s));
    previous.set(undo ? null : edit); preview.set(null);
  }
  return (
    <View class="gap-3">
      <Each of={p.sentences}>{(text, i) =>
        <Button selected={index() === i()} disabled={busy()} class="min-h-10 justify-center rounded-lg p-2 hover:bg-muted selected:bg-primary/10 focus-visible:ring-2"
          onPress={() => { index.set(i()); preview.set(null); }}>
          <Text class="text-sm leading-5 text-foreground">{text()}</Text>
        </Button>}
      </Each>
      <If when={preview()} else={
        <Buttons actions={p.actions.map(a => ({...a, disabled: a.disabled || busy() || index() >= p.sentences.length,
          run: () => rewrite(a)}))} />}>
        {edit => <View class="gap-2">
          <Text class="rounded-lg bg-success/10 p-3 text-sm leading-5 text-foreground">{edit().after}</Text>
          <View class="flex-row gap-2">
            <Chip label={p.labels.accept} active onPress={() => apply(false)} disabled={p.sentences[edit().index] !== edit().before} />
            <Chip label={p.labels.reject} onPress={() => preview.set(null)} />
          </View>
        </View>}
      </If>
      <If when={previous()}>{edit => <Chip quiet label={p.labels.undo} icon="undo-2"
        disabled={busy() || p.sentences[edit().index] !== edit().after} onPress={() => apply(true)} />}</If>
    </View>
  );
}

export interface EditorTool extends Option { icon: IconName; command: RichCommand; mark?: string }
/** The host owns the session and can inspect its document or dispatch its own commands. */
export function RichTextEditor(p: {
  editor: RichEditorSession; label: string; placeholder?: string; tools: readonly EditorTool[];
  onChange?: (markdown: string) => void; actions?: readonly ButtonAction[]; height?: number;
}) {
  const revision = signal(0);
  effect(() => {
    const session = p.editor;
    revision.set(session.revision);
    cleanup(session.on("revision", () => revision.set(session.revision)));
  });
  function state(tool: EditorTool) {
    revision();
    return {active: !!tool.mark && p.editor.isActive(tool.mark), disabled: tool.disabled || !p.editor.can(tool.command)};
  }
  return (
    <View class="gap-2">
      <View class="flex-row flex-wrap gap-1 border-b border-border pb-2" role="toolbar" accessibilityLabel={p.label}>
        <Each of={p.tools} key={t => t.id}>{t =>
          <IconButton compact label={t().label} icon={t().icon} active={state(t()).active} disabled={state(t()).disabled}
            onPress={() => { p.editor.run(t().command); p.editor.focus(); }} />}
        </Each>
      </View>
      <RichEditor editor={p.editor} accessibilityLabel={p.label} placeholder={p.placeholder}
        class="rounded-lg bg-muted" style={{height: p.height ?? 168}}
        classes={{content: "p-3 text-base text-foreground", placeholder: "text-muted-foreground"}}
        styles={{content: {fontFamily: devFonts.sans}}} onChange={() => p.onChange?.(p.editor.getMarkdown())} />
      <If when={p.actions}><Buttons actions={p.actions ?? []} /></If>
    </View>
  );
}
