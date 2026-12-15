import { Text } from "nsh-design/typography";
import { cleanup, effect, signal, View } from "nsh";
import { Button } from "nsh-design";
import type { LeafAccessibility, TsxLeafCatalogImplementation } from "nsh-gen-ui";
import definition from "./catalog.json";
import { CodeBlock } from "./content.tsx";
import type { CopyAction } from "./conversation.tsx";

function SampleCopyButton(p: { testID?: string; text: string; copy: CopyAction }) {
  const state = signal<"idle" | "pending" | "copied" | "failed">("idle");
  let attempt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  effect(() => {
    void p.text;
    state.set("idle");
    cleanup(() => { attempt++; clearTimeout(timer); });
  });
  async function run() {
    if (state() === "pending") return;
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
  const label = () => state() === "copied" ? p.copy.copied : state() === "failed" ? p.copy.failed : p.copy.label;
  return (
    <Button testID={p.testID} variant="ghost" size="xs" disabled={state() === "pending"} onPress={run}>
      {label()}
    </Button>
  );
}

/** Only passive content belongs in model-produced surfaces. */
export function devCatalog(options: { sampleLabel: string; copy?: CopyAction }): TsxLeafCatalogImplementation {
  return {
    definition,
    components: {
      CodeSample(ctx) {
        const { sourceCode, codeLanguage } = ctx.props;
        // The renderer does not check props against the schema. Throwing shows the app's fallback for this block only.
        if (typeof sourceCode !== "string" || sourceCode.length === 0) {
          throw new Error("CodeSample needs sourceCode");
        }
        if (codeLanguage !== undefined && (typeof codeLanguage !== "string" || codeLanguage.length === 0)) {
          throw new Error("CodeSample codeLanguage must be a non-empty string");
        }
        return (
          <View testID={ctx.testID} {...accessibilityProps(ctx.accessibility)} class="gap-2 rounded-lg bg-ai-narrative p-3">
            <If when={options.copy} else={<Text class="text-xs font-medium text-ai-narrative-foreground">{options.sampleLabel}</Text>}>
              {copy => (
                <View class="flex-row items-center justify-between gap-2">
                  <Text class="text-xs font-medium text-ai-narrative-foreground">{options.sampleLabel}</Text>
                  <SampleCopyButton testID={ctx.testID + "-copy"} text={sourceCode} copy={copy()} />
                </View>
              )}
            </If>
            <CodeBlock testID={ctx.testID + "-code"} modelText code={sourceCode} language={codeLanguage} />
          </View>
        );
      },
    },
  };
}

function accessibilityProps({ label, description, liveRegion, hidden }: LeafAccessibility) {
  return {
    accessibilityLabel: label,
    accessibilityDescription: description,
    accessibilityLiveRegion: liveRegion === "polite" || liveRegion === "assertive" ? liveRegion : undefined,
    accessibilityElementsHidden: hidden,
  } as const;
}
