import { Image, signal, View, type JSX } from "nsh";
import { Text, Input } from "nsh-design/typography";
import { Chip, IconButton, Meter, Row, type Option } from "../parts.tsx";
import { Buttons, NumberField, Slider, type ButtonAction } from "./controls.tsx";

export interface TuningParameter extends Option { min: number; max: number; step?: number; unit?: string }
export function DesignTuner(p: {
  title: string; params: readonly TuningParameter[]; values: Readonly<Record<string, number>>;
  onChange: (values: Record<string, number>) => void; preview: JSX.Element; tune?: ButtonAction; status?: string;
}) {
  return (
    <View class="gap-3">
      <Row title={p.title} icon="pencil-ruler" detail={p.status} />
      {p.preview}
      <Each of={p.params} key={param => param.id}>{param =>
        <Slider label={param().label} min={param().min} max={param().max} step={param().step}
          value={p.values[param().id] ?? param().min} disabled={param().disabled} format={n => n + (param().unit ?? "")}
          onChange={n => { if (typeof n === "number") p.onChange({...p.values, [param().id]: n}); }} />}</Each>
      <If when={p.tune}>{a => <Buttons actions={[a()]} />}</If>
    </View>
  );
}

export interface Slide extends Option {
  src?: string; alt?: string; content?: JSX.Element; progress?: number; failure?: string;
}
export interface CarouselLabels {
  previous: string; next: string; keep: string; remove: string; retry: string; empty: string;
}
export function Carousel(p: {
  label: string; slides: readonly Slide[]; labels: CarouselLabels; height?: number;
  index: number; onIndex: (index: number) => void; onRetry?: (slide: Slide) => void;
  keep?: { ids: readonly string[]; onChange: (ids: string[]) => void };
}) {
  const index = () => Math.max(0, Math.min(p.index, p.slides.length - 1));
  const current = () => p.slides[index()];
  const kept = (s: Slide) => !!p.keep?.ids.includes(s.id);
  function move(delta: number) {
    const next = index() + delta;
    if (next >= 0 && next < p.slides.length) p.onIndex(next);
  }
  return (
    <View class="gap-2">
      <Row title={p.label}>
        <View class="flex-row items-center gap-1">
          <IconButton label={p.labels.previous} disabled={index() === 0} icon="chevron-left" onPress={() => move(-1)} />
          <Text class="text-xs tabular-nums text-muted-foreground">{p.slides.length ? index() + 1 : 0} / {p.slides.length}</Text>
          <IconButton label={p.labels.next} disabled={index() >= p.slides.length - 1} icon="chevron-right" onPress={() => move(1)} />
        </View>
      </Row>
      <If when={current()} else={<Text class="text-sm text-muted-foreground">{p.labels.empty}</Text>}>{slide =>
        <View class="gap-2">
          <View class="overflow-hidden rounded-xl bg-muted focus-visible:ring-2" style={{height: p.height ?? 200}}
            focusable accessibilityLabel={slide().alt ?? slide().label} captureKeys={["ArrowLeft", "ArrowRight"]}
            onKeyDown={e => { if (e.key === "ArrowLeft") move(-1); if (e.key === "ArrowRight") move(1); }}
            onPanEnd={e => {
              if (!e.cancelled && Math.abs(e.translation.x) > Math.max(40, Math.abs(e.translation.y))) move(e.translation.x < 0 ? 1 : -1);
            }}>
            <If when={slide().src}>{url =>
              <Image class="flex-1" accessible accessibilityLabel={slide().alt ?? slide().label} src={url()} />}</If>
            {slide().content}
            <If when={slide().progress !== undefined}>
              <View class="absolute inset-x-3 bottom-3"><Meter label={slide().label} value={slide().progress ?? 0} /></View>
            </If>
            <If when={slide().failure}>
              <View class="absolute inset-0 items-center justify-center gap-3 bg-card/90">
                <Text role="alert" class="text-sm text-destructive">{slide().failure}</Text>
                <If when={p.onRetry}><Chip label={p.labels.retry} icon="rotate-ccw" onPress={() => p.onRetry?.(slide())} /></If>
              </View>
            </If>
          </View>
          <Row title={slide().label} detail={slide().detail}>
            <If when={p.keep && !slide().failure && slide().progress === undefined}>{() =>
              <Chip icon="star" label={kept(slide()) ? p.labels.remove : p.labels.keep} active={kept(slide())}
                onPress={() => p.keep?.onChange(kept(slide()) ? p.keep.ids.filter(id => id !== slide().id)
                  : [...p.keep.ids, slide().id])} />}</If>
          </Row>
        </View>}
      </If>
    </View>
  );
}

export interface GenerationRequest {
  prompt: string; styles: string[]; shape: string; model: string; count: number; references: string[];
  variationOf?: string; retry?: string;
}
export function ImageGeneration(p: {
  title: string; styles: readonly Option[]; shapes: readonly Option[]; models: readonly Option[];
  value: GenerationRequest; onChange: (value: GenerationRequest) => void; images: readonly Slide[];
  onGenerate: (request: GenerationRequest) => void | Promise<void>; busy?: string;
  labels: CarouselLabels & {prompt: string; generate: string; count: string; vary: string; gallery: string};
}) {
  const index = signal(0);
  const pending = signal(false);
  const failed = signal("");
  const current = () => p.images[Math.max(0, Math.min(index(), p.images.length - 1))];
  const ready = () => p.value.prompt.trim() && p.shapes.some(o => o.id === p.value.shape && !o.disabled) &&
    p.models.some(o => o.id === p.value.model && !o.disabled) && Number.isInteger(p.value.count) &&
    p.value.count >= 1 && p.value.count <= 4 && !p.busy && !pending();
  function update(changes: Partial<GenerationRequest>) { p.onChange({...p.value, ...changes}); }
  async function generate(variationOf?: string, retry?: string) {
    if (!ready()) return;
    failed.set("");
    pending.set(true);
    try {
      await p.onGenerate({...p.value, prompt: p.value.prompt.trim(), styles: [...p.value.styles],
        references: [...p.value.references], count: variationOf || retry ? 1 : p.value.count, variationOf, retry});
      if (!retry) index.set(0);
    } finally { pending.set(false); }
  }
  return (
    <View class="gap-3">
      <Row title={p.title} icon="image" />
      <Input multiline class="min-h-20 rounded-lg border border-border p-3 text-sm leading-5 text-foreground"
        accessibilityLabel={p.labels.prompt} placeholder={p.labels.prompt} value={p.value.prompt}
        onChange={e => update({prompt: e.value})} />
      <View class="flex-row flex-wrap gap-2">
        <Each of={p.styles} key={v => v.id}>{s =>
          <Chip label={s().label} icon={s().icon} active={p.value.styles.includes(s().id)} disabled={s().disabled}
            onPress={() => update({styles: p.value.styles.includes(s().id) ?
              p.value.styles.filter(id => id !== s().id) : [...p.value.styles, s().id]})} />}</Each>
      </View>
      <View class="flex-row flex-wrap gap-2">
        <Each of={p.shapes} key={o => o.id}>{s => <Chip label={s().label} icon="crop" disabled={s().disabled}
          active={p.value.shape === s().id} onPress={() => update({shape: s().id})} />}</Each>
        <Each of={p.models} key={o => o.id}>{m => <Chip label={m().label} icon={m().icon} disabled={m().disabled}
          active={p.value.model === m().id} onPress={() => update({model: m().id})} />}</Each>
      </View>
      <NumberField label={p.labels.count} min={1} max={4} value={p.value.count} onChange={n => { if (n) update({count: n}); }} />
      <Buttons actions={[
        {id: "generate", label: p.labels.generate, icon: "sparkles", busy: p.busy, disabled: !ready(), variant: "primary", run: () => generate()},
        {id: "vary", label: p.labels.vary, icon: "images", disabled: !ready() || !current() || !!current()?.failure, run: () => generate(current()?.id)},
      ]} />
      <Carousel label={p.labels.gallery} slides={p.images} index={index()} onIndex={index.set} labels={p.labels}
        onRetry={s => { void generate(undefined, s.id).catch(error => failed.set(String(error))); }}
        keep={{ ids: p.value.references, onChange: references => update({references}) }} />
      <If when={failed()}><Text role="alert" class="text-sm text-destructive">{failed()}</Text></If>
    </View>
  );
}
