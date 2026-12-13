import { Animated, Canvas, cleanup, createAnimatedValue, Easing, effect, reduceMotion, signal, token, View, type JSX } from "nsh";
import { Icon } from "nsh-design/icons";
import { Input, Text } from "nsh-design/typography";
import { StatusPill, StepTimeline, type Status, type Step } from "../activity.tsx";
import { Chip, IconButton, Meter, Row, type Option } from "../parts.tsx";
import { Badge, Buttons, type ButtonAction } from "./controls.tsx";

export function HumanHandoff(p: {
  title: string; reason: string; summary: string; people: readonly Option[]; assignee: string;
  onAssign: (id: string) => void; facts?: readonly { label: string; value: string }[];
  message: string; messageLabel: string; onChange: (text: string) => void;
  status?: Status; remaining?: string; actions: readonly ButtonAction[];
}) {
  const choosing = signal(false);
  const selected = () => p.people.find(o => o.id === p.assignee);
  return (
    <View class="gap-3">
      <Row title={p.title} detail={p.reason} icon="users-round">
        <If when={p.remaining}><Badge label={p.remaining!} icon="timer" tone="warning" /></If>
      </Row>
      <View class="gap-2 rounded-lg bg-muted p-3">
        <Text class="text-sm leading-5 text-foreground">{p.summary}</Text>
        <Each of={p.facts ?? []}>{f =>
          <Row title={f().label}><Text class="shrink text-sm text-foreground">{f().value}</Text></Row>}</Each>
      </View>
      <If when={selected()}>{person =>
        <Chip quiet icon="user-round" expanded={choosing()} label={person().label} detail={person().detail}
          onPress={() => choosing.set(!choosing())} />}</If>
      <If when={choosing() || !selected()}>
        <View class="flex-row flex-wrap gap-2">
          <Each of={p.people} key={person => person.id}>{person =>
            <Chip label={person().label} detail={person().detail} active={p.assignee === person().id}
              disabled={person().disabled} onPress={() => { p.onAssign(person().id); choosing.set(false); }} />}</Each>
        </View>
      </If>
      <Input multiline placeholder={p.messageLabel} accessibilityLabel={p.messageLabel} value={p.message}
        class="min-h-16 rounded-lg border border-border p-3 text-sm text-foreground" onChange={e => p.onChange(e.value)} />
      <If when={p.status}>{status => <StatusPill {...status()} />}</If>
      <Buttons actions={p.actions} />
    </View>
  );
}

export function BrowserSession(p: {
  title: string; location: string; preview: JSX.Element; steps: readonly Step[]; status: Status;
  paused: boolean; onPause: (value: boolean) => void; takeover: boolean; onTakeover: (value: boolean) => void;
  labels: { pause: string; resume: string; take: string; giveBack: string }; question?: JSX.Element;
  cursor?: {x: number; y: number; label: string};
}) {
  return (
    <View class="gap-3">
      <Row title={p.title} detail={p.location} icon="panels-top-left"><StatusPill {...p.status} /></Row>
      <View class="relative overflow-hidden rounded-lg border border-border">
        {p.preview}
        <If when={!p.takeover && p.cursor}>{() =>
          <View class="absolute flex-row items-center gap-1" style={{pointerEvents: "none",
            left: p.cursor!.x, top: p.cursor!.y}}>
            <Icon name="mouse-pointer-2" size={18} class="text-primary" />
            <Badge label={p.cursor!.label} tone="accent" />
          </View>}</If>
      </View>
      <View class="flex-row flex-wrap gap-2">
        <Chip icon={p.paused ? "play" : "pause"} disabled={p.takeover}
          label={p.paused ? p.labels.resume : p.labels.pause} onPress={() => p.onPause(!p.paused)} />
        <Chip icon="hand" active={p.takeover} label={p.takeover ? p.labels.giveBack : p.labels.take}
          onPress={() => p.onTakeover(!p.takeover)} />
      </View>
      <StepTimeline label={p.title} steps={p.steps} />
      {p.question}
    </View>
  );
}

export type VoiceState = "idle" | "listening" | "thinking" | "speaking" | "ended";
export function VoiceOrb(p: {
  state: VoiceState; caption: string; level: number; muted: boolean; elapsed?: string; detail?: string;
  onMute: (muted: boolean) => void; onStart: () => void; onEnd: () => void;
  labels: { start: string; end: string; mute: string; unmute: string; restart: string };
}) {
  const active = () => p.state !== "idle" && p.state !== "ended";
  const progress = createAnimatedValue(0);
  effect(() => {
    if (!active() || p.muted || reduceMotion()) { progress.set(0); return; }
    const loop = Animated.loop(Animated.timing(progress, {toValue: 1, duration: 1800, easing: Easing.linear}));
    loop.start();
    cleanup(() => loop.stop());
  });
  const breathe = progress.interpolate({inputRange: [0, 0.5, 1], outputRange: [0, 5, 0]});
  return (
    <View class="items-center gap-2">
      <View class="size-32 items-center justify-center">
        <Canvas class="absolute inset-0" draw={c => {
          const level = active() && !p.muted && Number.isFinite(p.level) ? Math.max(0, Math.min(p.level, 1)) : 0;
          c.fillStyle = token(p.muted ? "muted-foreground" : "primary");
          for (const [r, alpha] of [[48, 0.12], [40, 0.22], [32, 1]] as const) {
            c.globalAlpha = alpha; c.beginPath();
            c.arc(64, 64, breathe.add(r + level * 9), 0, Math.PI * 2); c.fill();
          }
        }} />
        <Icon name={p.muted ? "mic-off" : p.state === "speaking" ? "audio-lines" : "mic"} size={26}
          class={p.muted ? "text-background" : "text-primary-foreground"} />
      </View>
      <Text class="text-base font-semibold text-foreground" accessibilityLiveRegion="polite">{p.caption}</Text>
      <If when={p.elapsed}><Text class="font-mono text-xs text-muted-foreground">{p.elapsed}</Text></If>
      <If when={p.detail}><Text class="text-sm text-muted-foreground">{p.detail}</Text></If>
      <If when={active()} else={
        <Chip label={p.state === "ended" ? p.labels.restart : p.labels.start} icon="mic" active onPress={p.onStart} />}>
        <View class="flex-row flex-wrap items-center gap-2">
          <Chip icon={p.muted ? "mic" : "mic-off"} label={p.muted ? p.labels.unmute : p.labels.mute}
            onPress={() => p.onMute(!p.muted)} />
          <Chip label={p.labels.end} icon="circle-stop" onPress={p.onEnd} />
        </View>
      </If>
    </View>
  );
}

export interface ArtifactVersion extends Option { content: JSX.Element; summary?: string }
export function ArtifactCard(p: {
  name: string; kind: string; versions: readonly ArtifactVersion[]; index: number; onChange: (index: number) => void;
  labels: { previous: string; next: string }; status?: Status; progress?: number; actions?: readonly ButtonAction[];
}) {
  const current = () => p.versions[p.index];
  return (
    <View class="gap-3">
      <Row title={p.name} detail={p.kind} icon="file-text">
        <If when={p.status}>{s => <StatusPill {...s()} />}</If>
      </Row>
      <If when={p.progress !== undefined}><Meter label={p.name} value={p.progress!} /></If>
      <If when={current()}>{version =>
        <View class="gap-2">
          <Row title={version().label} detail={version().detail}>
            <View class="flex-row items-center gap-1">
              <IconButton icon="chevron-left" label={p.labels.previous} disabled={p.index <= 0} onPress={() => p.onChange(p.index - 1)} />
              <Text class="text-xs tabular-nums text-muted-foreground">{p.index + 1} / {p.versions.length}</Text>
              <IconButton icon="chevron-right" label={p.labels.next} disabled={p.index >= p.versions.length - 1} onPress={() => p.onChange(p.index + 1)} />
            </View>
          </Row>
          {version().content}
          <If when={version().summary}><Text class="text-sm text-muted-foreground">{version().summary}</Text></If>
        </View>}
      </If>
      <If when={p.actions}><Buttons actions={p.actions ?? []} /></If>
    </View>
  );
}
