import { Text } from "nsh-design/typography";
import { View } from "nsh";
import type { LeafAccessibility, TsxLeafCatalogImplementation } from "nsh-gen-ui";
import definition from "./catalog.json";
import { CodeBlock } from "./content.tsx";

/** Only passive content belongs in model-produced surfaces. */
export function devCatalog(options: { sampleLabel: string }): TsxLeafCatalogImplementation {
  return {
    definition,
    components: {
      CodeSample(ctx) {
        const { sourceCode, codeLanguage } = ctx.props;
        // The renderer does not check props against the schema. Throwing shows the app's fallback for this block only.
        if (typeof sourceCode !== "string") throw new Error("CodeSample needs sourceCode");
        return (
          <View testID={ctx.testID} {...accessibilityProps(ctx.accessibility)} class="gap-2 rounded-lg bg-ai-narrative p-3">
            <Text class="text-xs font-medium text-ai-narrative-foreground">{options.sampleLabel}</Text>
            <CodeBlock testID={ctx.testID + "-code"} modelText code={sourceCode} language={typeof codeLanguage === "string" ? codeLanguage : undefined} />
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
