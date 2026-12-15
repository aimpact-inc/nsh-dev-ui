import { cleanup, effect, signal, View } from "nsh";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "nsh-design";
import { Text, Input } from "nsh-design/typography";
import { Chip, IconButton, Meter, type Action, type Option } from "./parts.tsx";

export type Rating = "up" | "down" | null;
export interface CopyAction {
  label: string;
  copied: string;
  failed: string;
  write: (text: string) => void | Promise<void>;
}

function CopyButton(p: { text: string; copy: CopyAction; disabled?: boolean }) {
  const state = signal<"idle" | "pending" | "copied" | "failed">("idle");
  let attempt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  effect(() => {
    void p.text;
    state.set("idle");
    cleanup(() => { attempt++; clearTimeout(timer); });
  });
  async function run() {
    if (state() === "pending" || p.disabled) return;
    const id = ++attempt;
    clearTimeout(timer);
    state.set("pending");
    try {
      await p.copy.write(p.text);
      if (id !== attempt) return;
      state.set("copied");
    } catch {
      if (id !== attempt) return;
      state.set("failed");
    }
    timer = setTimeout(() => state.set("idle"), 1600);
  }
  return (
    <Chip quiet disabled={p.disabled || state() === "pending"} icon={state() === "copied" ? "check" : "copy"}
      label={state() === "copied" ? p.copy.copied : state() === "failed" ? p.copy.failed : p.copy.label} onPress={run} />
  );
}

export interface ResponseActions {
  actions?: readonly Action[];
  copy?: CopyAction;
  streaming?: boolean;
  rating?: {
    value: Rating; positive: string; negative: string; onChange: (rating: Rating) => void;
    reasons?: readonly Action[];
  };
  playback?: { playing: boolean; play: string; pause: string; elapsed: number; duration: number; onToggle: () => void };
  meta?: string;
}

function clock(seconds: number) {
  const value = Math.max(0, Math.floor(seconds));
  return Math.floor(value / 60) + ":" + String(value % 60).padStart(2, "0");
}

export function AnswerActionBar(p: ResponseActions & { text?: string }) {
  const showReasons = signal(false);
  function rate(value: "up" | "down") {
    if (!p.rating || p.streaming) return;
    const next = p.rating.value === value ? null : value;
    showReasons.set(next === "down");
    p.rating.onChange(next);
  }
  return (
    <View class="gap-2">
      <View class="flex-row flex-wrap items-center gap-1">
        <If when={p.copy}>{c => <CopyButton disabled={p.streaming} text={p.text ?? ""} copy={c()} />}</If>
        <Each of={p.actions ?? []} key={a => a.id}>
          {a => <Chip quiet icon={a().icon} label={a().label} detail={a().detail} disabled={a().disabled || p.streaming}
            onPress={() => a().run()} />}
        </Each>
        <If when={p.rating}>{r => <>
          <IconButton compact icon="thumbs-up" label={r().positive} active={r().value === "up"}
            disabled={p.streaming} onPress={() => rate("up")} />
          <IconButton compact icon="thumbs-down" label={r().negative} active={r().value === "down"}
            disabled={p.streaming} onPress={() => rate("down")} />
        </>}</If>
        <If when={p.playback}>{audio =>
          <Chip quiet icon={audio().playing ? "pause" : "volume-2"} label={audio().playing ? audio().pause : audio().play}
            disabled={p.streaming} onPress={() => audio().onToggle()} />
        }</If>
        <If when={p.meta}>{meta => <Text class="text-xs text-muted-foreground">{meta()}</Text>}</If>
      </View>
      <If when={p.playback && (p.playback.playing || p.playback.elapsed > 0)}>
        <View class="flex-row items-center gap-3 px-2">
          <View class="flex-1">
            <Meter label={p.playback?.play ?? ""} value={100 * (p.playback?.elapsed ?? 0) / (p.playback?.duration || 1)} />
          </View>
          <Text class="text-xs tabular-nums text-muted-foreground">{clock(p.playback?.elapsed ?? 0)} / {clock(p.playback?.duration ?? 0)}</Text>
        </View>
      </If>
      <If when={showReasons() && p.rating?.value === "down" && p.rating.reasons?.length}>
        <View class="flex-row flex-wrap gap-2">
          <Each of={p.rating?.reasons ?? []} key={reason => reason.id}>
            {reason => <Chip label={reason().label} disabled={reason().disabled}
              onPress={() => { showReasons.set(false); reason().run(); }} />}
          </Each>
        </View>
      </If>
    </View>
  );
}

export interface ResponseVersion {
  id: string;
  text: string;
  changed?: string;
  meta?: string;
}

export function ResponseVersions(p: {
  previousLabel?: string; nextLabel?: string;
  index: number; versions: readonly ResponseVersion[]; onChange: (index: number) => void;
  regenerate?: Action; streaming?: boolean; copy?: CopyAction; prompt?: string;
}) {
  const index = () => Math.max(0, Math.min(p.index, p.versions.length - 1));
  const current = () => p.versions[index()];
  return (
    <View class="gap-3">
      <If when={p.prompt}>{prompt =>
        <Text class="self-end rounded-xl bg-muted px-3 py-2 text-sm text-foreground">{prompt()}</Text>
      }</If>
      <If when={current()}>{version => {
        const start = () => version().changed ? version().text.indexOf(version().changed!) : -1;
        return (
          <View class="gap-2">
            <If when={start() >= 0} else={<Text class="text-sm leading-6 text-foreground">{version().text}</Text>}>
              <Text class="text-sm leading-6 text-foreground">{version().text.slice(0, start())}<Text class="bg-success/10 font-medium text-success">{version().changed}</Text>{version().text.slice(start() + (version().changed?.length ?? 0))}</Text>
            </If>
            <If when={version().meta}>{meta => <Text class="text-xs text-muted-foreground">{meta()}</Text>}</If>
          </View>
        );
      }}</If>
      <View class="flex-row flex-wrap items-center gap-1">
        <IconButton compact icon="chevron-left" label={p.previousLabel ?? "Previous response"}
          disabled={p.streaming || index() <= 0} onPress={() => p.onChange(index() - 1)} />
        <Text class="text-sm tabular-nums text-muted-foreground">{p.versions.length ? index() + 1 : 0} / {p.versions.length}</Text>
        <IconButton compact icon="chevron-right" label={p.nextLabel ?? "Next response"}
          disabled={p.streaming || index() + 1 >= p.versions.length} onPress={() => p.onChange(index() + 1)} />
        <If when={p.regenerate}>{a => <Chip icon="refresh-cw" label={a().label}
          disabled={p.streaming || a().disabled} onPress={() => a().run()} />}</If>
        <If when={p.copy}>{copy => <CopyButton text={current()?.text ?? ""} copy={copy()}
          disabled={p.streaming || !current()} />}</If>
      </View>
    </View>
  );
}

export function FeedbackSheet(p: {
  open: boolean; title: string; placeholder: string; choices: readonly Option[]; submitLabel: string;
  note?: string; cancelLabel?: string; errorLabel?: string; busyLabel?: string;
  onClose: () => void; onSubmit: (reasons: readonly string[], note: string) => void | Promise<void>;
}) {
  // An initially open sheet needs a host window before GTK can attach the overlay.
  const ready = signal(!p.open);
  if (!ready()) {
    const frame = requestAnimationFrame(() => ready.set(true));
    cleanup(() => cancelAnimationFrame(frame));
  }
  const reasons = signal<string[]>([]);
  const note = signal("");
  const busy = signal(false);
  const error = signal(false);
  const selected = () => p.choices.filter(c => !c.disabled && reasons().includes(c.id)).map(c => c.id);
  const valid = () => selected().length > 0 || !!note().trim();
  let session = 0;
  effect(() => {
    if (!p.open) {
      session++;
      reasons.set([]);
      note.set("");
      busy.set(false);
      error.set(false);
    }
  });
  async function submit() {
    if (!valid() || busy()) return;
    const id = session;
    error.set(false);
    busy.set(true);
    try {
      await p.onSubmit(selected(), note().trim());
      if (session === id) p.onClose();
    } catch {
      if (session === id) error.set(true);
    } finally {
      if (session === id) busy.set(false);
    }
  }
  return (
    <Sheet open={ready() && p.open} side="bottom" dismissible={!busy()}
      onOpenChange={open => { if (!open && !busy()) p.onClose(); }}
      accessibilityLabel={p.title} class="rounded-t-xl">
      <SheetHeader>
        <SheetTitle>{p.title}</SheetTitle>
      </SheetHeader>
      <SheetContent class="gap-4">
        <View class="flex-row flex-wrap gap-2">
          <Each of={p.choices} key={c => c.id}>
            {c => <Chip label={c().label} disabled={c().disabled || busy()} active={reasons().includes(c().id)}
              onPress={() => reasons.set(reasons().includes(c().id)
                ? reasons().filter(id => id !== c().id) : [...reasons(), c().id])} />}
          </Each>
        </View>
        <Input multiline disabled={busy()} value={note()} onChange={e => note.set(e.value)} placeholder={p.placeholder}
          accessibilityLabel={p.placeholder} class="min-h-20 max-h-40 rounded-lg bg-muted p-3 text-sm text-foreground" />
        <If when={p.note}>{text => <Text class="text-xs text-muted-foreground">{text()}</Text>}</If>
        <If when={error()}><Text role="alert" class="text-sm text-destructive">{p.errorLabel ?? "Could not send feedback. Try again."}</Text></If>
      </SheetContent>
      <SheetFooter>
        <View class="flex-row flex-wrap justify-end gap-2">
          <Chip quiet disabled={busy()} label={p.cancelLabel ?? "Cancel"} onPress={p.onClose} />
          <Chip active label={busy() ? p.busyLabel ?? p.submitLabel : p.submitLabel} disabled={busy() || !valid()} onPress={submit} />
        </View>
      </SheetFooter>
    </Sheet>
  );
}
