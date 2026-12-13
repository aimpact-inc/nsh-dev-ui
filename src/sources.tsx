import { signal, View, type JSX } from "nsh";
import { HoverCard } from "nsh/base";
import { Text } from "nsh-design/typography";
import { Chip, IconButton, Meter, Row, type Option } from "./parts.tsx";
import { accentText } from "./activity.tsx";

export interface Citation extends Option {
  quote: string;
  kind?: string;
  relevance?: number;
  onOpen?: () => void;
}

/** Show only the literal excerpt and the optional mark, never arbitrary HTML. */
function Quote(p: { text: string }) {
  return (
    <Text class="text-sm leading-5 text-foreground">
      <Each of={p.text.split(/(<mark>[^<>]*<\/mark>)/g)}>
        {str => <Text class={str().startsWith("<mark>") ? "bg-primary/10 font-semibold " + accentText : "text-foreground"}>
          {str().replace(/^<mark>|<\/mark>$/g, "")}
        </Text>}
      </Each>
    </Text>
  );
}

export function CitationHoverCard(p: {
  source: Citation; children?: JSX.Element;
  open?: boolean; onOpenChange?: (open: boolean) => void;
}) {
  return (
    <HoverCard open={p.open} openDelay={250} onOpenChange={e => p.onOpenChange?.(e.open)}
      popupClass="w-72 gap-3 rounded-xl border border-border bg-card p-4 shadow-lg"
      trigger={<View class="align-middle">{p.children ?? <Text class="text-sm font-medium text-primary">{p.source.label}</Text>}</View>}>
      <Row icon={p.source.icon ?? "book-open"} title={p.source.label} detail={p.source.detail} />
      <Quote text={p.source.quote} />
      <If when={p.source.onOpen}><Chip icon="external-link" label={p.source.label} onPress={() => p.source.onOpen?.()} /></If>
    </HoverCard>
  );
}

export interface SourceList {
  label: string;
  sources: readonly Citation[];
  filters?: readonly Option[];
  allLabel?: string;
}

export function SourceStack(p: SourceList & {
  open?: boolean; onOpenChange?: (open: boolean) => void;
  selected?: string; children?: JSX.Element;
}) {
  const localOpen = signal(false);
  const open = () => p.open ?? localOpen();
  const filter = signal<string | null>(null);
  const visible = () => p.sources.filter(s => !filter() || s.kind === filter());
  function toggle() {
    const next = !open();
    if (p.open === undefined) localOpen.set(next);
    p.onOpenChange?.(next);
  }
  return (
    <View class="gap-2">
      {p.children}
      <View class="self-start">
        <Chip icon={open() ? "chevron-down" : "layers"} label={p.label + " · " + p.sources.length}
          expanded={open()} onPress={toggle} />
      </View>
      <If when={open()}>
        <If when={p.filters?.length}>
          <View class="flex-row flex-wrap gap-2">
            <Chip label={p.allLabel ?? "All"} active={!filter()} onPress={() => filter.set(null)} />
            <Each of={p.filters ?? []} key={f => f.id}>
              {f => <Chip label={f().label} icon={f().icon} disabled={f().disabled}
                active={filter() === f().id} onPress={() => filter.set(f().id)} />}
            </Each>
          </View>
        </If>
        <Each of={visible()} key={s => s.id}>
          {s => <View class={"gap-2 rounded-lg border p-3 " + (p.selected === s().id ? "border-primary bg-primary/5" : "border-border")}>
            <Row icon={s().icon ?? "book-open"} title={s().label} detail={s().detail}>
              <If when={s().onOpen}>
                <IconButton compact icon="external-link" label={s().label} onPress={() => s().onOpen?.()} />
              </If>
            </Row>
            <Quote text={s().quote} />
            <If when={Number.isFinite(s().relevance)}>
              <View class="flex-row items-center gap-2">
                <View class="flex-1"><Meter value={(s().relevance ?? 0) * 100} label={s().label} /></View>
                <Text class="text-xs tabular-nums text-muted-foreground">{Math.round((s().relevance ?? 0) * 100)}%</Text>
              </View>
            </If>
          </View>}
        </Each>
      </If>
    </View>
  );
}
