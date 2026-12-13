import { Text, fonts as devFonts, ensureFonts } from "nsh-design/typography";
import { signal, View } from "nsh";
import { Chip, type Action } from "./parts.tsx";
import { CitationHoverCard, SourceStack, type SourceList } from "./sources.tsx";
import { AnswerActionBar, type ResponseActions } from "./conversation.tsx";
import { Thinking } from "./thinking.tsx";
import { DiffView, TextView } from "nsh/base";

export function FileChange(props: { path: string; added: number; removed: number }) {
  return (
    <View class="flex-row items-center gap-3">
      <Text class="flex-1 font-mono text-xs text-foreground">{props.path}</Text>
      <Text class="font-mono text-xs text-success">+{props.added}</Text>
      <Text class="font-mono text-xs text-destructive">−{props.removed}</Text>
    </View>
  );
}

/** Use a structured block so backticks inside the sample cannot end it. */
export function CodeBlock(props: { code: string; language?: string; testID?: string; modelText?: boolean }) {
  ensureFonts();
  return (
    <TextView testID={props.testID} selectable links="report" codeBlockLanguageLabel={false}
      document={{ blocks: [{ type: "codeBlock", code: props.code, language: props.language }] }}
      styles={{ codeBlockCode: { fontFamily: devFonts.mono } }}
      classes={{
        codeBlock: "rounded-lg bg-muted p-3",
        codeBlockCode: props.modelText ? "font-mono text-xs text-ai-narrative-foreground" : "font-mono text-xs text-foreground"
      }} />
  );
}

export function DiffViewer(props: {
  before: string; after: string; language?: string; layout?: "unified" | "split"; height?: number; testID?: string;
}) {
  ensureFonts();
  return (
    <DiffView testID={props.testID} oldValue={props.before} newValue={props.after}
      language={props.language} layout={props.layout ?? "unified"} indicators="classic" softWrap style={{ height: props.height ?? 180 }}
      class="overflow-hidden rounded-lg bg-muted" />
  );
}

const numberedCitations = [{ name: "citation", pattern: "\\[([1-9][0-9]*)\\]" }];

/** One turn. Key a list of these by message ID to retain streaming state. */
export function LiveAnswer(props: {
  markdown: string;
  streaming: boolean;
  testID?: string;
  question?: string;
  activity?: { label: string; summary: string; active: boolean };
  references?: SourceList;
  controls?: ResponseActions;
  followUps?: readonly Action[];
}) {
  ensureFonts();
  const pinned = signal<string | undefined>(undefined);
  const open = signal(false);
  const ref = (n: string) => props.references?.sources[Number(n) - 1];
  const visible = () => props.streaming && props.references
    ? props.markdown.replace(/\[\d*$/, "") : props.markdown;
  function copyText() {
    // Keep code samples intact, even when they contain array subscripts.
    return props.markdown.replace(/(`+)[\s\S]*?\1|[ \t]*\[(\d+)\]/g,
      (match, code, n) => !code && ref(n) ? "" : match);
  }
  function toggle(id: string) {
    const next = pinned() === id ? undefined : id;
    pinned.set(next);
    open.set(!!next);
  }
  return (
    <View class="gap-3">
      <If when={props.question}>{q => <Text class="self-end rounded-xl bg-muted px-3 py-2 text-sm text-foreground">{q()}</Text>}</If>
      <If when={props.activity}>{activity => <Thinking label={activity().label} active={activity().active} summary={activity().summary} />}</If>
      <TextView testID={props.testID} selectable markdown={visible()} links="report"
        extensions={props.references ? numberedCitations : []}
        renderCustom={node => {
          const n = node.attributes?.["1"] ?? "";
          const source = ref(n);
          if (!source) return <Text class="text-sm text-foreground">{node.text}</Text>;
          return (
            <CitationHoverCard source={source}>
              <View class="h-5 min-w-5 items-center justify-center rounded-full bg-primary/10 px-1"
                role="button" accessibilityLabel={source.label} onPress={() => toggle(source.id)}>
                <Text class="text-xs font-semibold text-primary">{n}</Text>
              </View>
            </CitationHoverCard>
          );
        }}
        options={{ streaming: props.streaming, html: false, images: false, links: false }}
        styles={{ root: { fontFamily: devFonts.sans }, code: { fontFamily: devFonts.mono }, codeBlockCode: { fontFamily: devFonts.mono } }}
        classes={{ root: "text-sm text-foreground", code: "font-mono text-xs bg-muted" }}
        streamingCaret={props.streaming ? <View class="h-4 w-0.5 bg-primary" /> : null} />
      <If when={props.references}>{refs =>
        <SourceStack label={refs().label} sources={refs().sources} filters={refs().filters} allLabel={refs().allLabel}
          selected={pinned()} open={open()}
          onOpenChange={v => { open.set(v); if (!v) pinned.set(undefined); }} />
      }</If>
      <If when={!props.streaming}>
        <If when={props.controls}>{controls =>
          <AnswerActionBar text={copyText()} actions={controls().actions} copy={controls().copy} meta={controls().meta}
            playback={controls().playback} rating={controls().rating} streaming={controls().streaming} />
        }</If>
        <Each of={props.followUps ?? []} key={item => item.id}>
          {item => <Chip icon="arrow-up-right" quiet label={item().label} disabled={item().disabled} onPress={() => item().run()} />}
        </Each>
      </If>
    </View>
  );
}
