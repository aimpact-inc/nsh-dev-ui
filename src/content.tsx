import { Text } from "./typography.tsx";
import { View } from "nsh";
import { Actions, type Action } from "./parts.tsx";
import { SourceStack, type Citation } from "./conversation.tsx";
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
  return (
    <TextView testID={props.testID} selectable links="report" codeBlockLanguageLabel={false}
      document={{ blocks: [{ type: "codeBlock", code: props.code, language: props.language }] }}
      classes={{
        codeBlock: "rounded-lg bg-muted p-3",
        codeBlockCode: props.modelText ? "font-mono text-xs text-ai-narrative-foreground" : "font-mono text-xs text-foreground"
      }} />
  );
}

export function DiffViewer(props: {
  before: string; after: string; language?: string; layout?: "unified" | "split"; height?: number; testID?: string;
}) {
  return (
    <DiffView testID={props.testID} oldValue={props.before} newValue={props.after}
      language={props.language} layout={props.layout ?? "unified"} indicators="classic" softWrap style={{ height: props.height ?? 180 }}
      class="overflow-hidden rounded-lg bg-muted" />
  );
}

/** One turn. Hosts can key a list of these by message ID to retain streaming state. */
export function LiveAnswer(props: {
  markdown: string;
  streaming: boolean;
  testID?: string;
  references?: { label: string; sources: readonly Citation[] };
  actions?: readonly Action[];
}) {
  return (
    <View class="gap-2">
      <TextView testID={props.testID} selectable markdown={props.markdown} links="report"
        options={{ streaming: props.streaming, html: false, images: false, links: false }}
        classes={{ root: "text-sm text-foreground", code: "font-mono text-xs bg-muted" }}
        streamingCaret={props.streaming ? <View class="h-4 w-0.5 bg-primary" /> : null} />
      <If when={props.references}>
        {refs => <SourceStack label={refs().label} sources={refs().sources} />}
      </If>
      <If when={props.streaming ? undefined : props.actions}>{actions => <Actions actions={actions()} />}</If>
    </View>
  );
}
