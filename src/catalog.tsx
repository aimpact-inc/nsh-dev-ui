import { Text } from "nsh-design/typography";
import { View } from "nsh";
import type { CatalogImplementation } from "nsh-gen-ui";
import definition from "./catalog.json";
import { CodeBlock } from "./content.tsx";

/** Only passive content belongs in model-produced surfaces. */
export function devCatalog(options: { sampleLabel: string }): CatalogImplementation {
  return {
    definition,
    components: {
      CodeSample: {
        render(ctx) {
          function field(key: "sourceCode" | "codeLanguage") {
            const value = ctx.props()[key];
            return typeof value === "string" ? value : undefined;
          }
          return (
            <View testID={ctx.testID} ref={ctx.ref} {...ctx.accessibility()} class="gap-2 rounded-lg bg-ai-narrative p-3">
              <Text class="text-xs font-medium text-ai-narrative-foreground">{options.sampleLabel}</Text>
              <CodeBlock testID={ctx.testID + "-code"} modelText code={field("sourceCode") ?? ""} language={field("codeLanguage")} />
            </View>
          );
        },
      },
    },
  };
}
