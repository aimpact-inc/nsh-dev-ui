import { mount, signal, Text, View } from "nsh";
import { GenUiSurface, HybridCatalogRegistry, type CreateSurfaceMessage } from "nsh-gen-ui";
import { devCatalog } from "dev-ui/catalog";

const catalog = devCatalog({ sampleLabel: "AI code sample" });
const registry = new HybridCatalogRegistry().registerLeafCatalog(catalog);
const rev = signal(1);

function surface(surfaceId: string, props: Record<string, unknown>): CreateSurfaceMessage {
  return {
    version: "1.0",
    createSurface: {
      surfaceId, catalogId: catalog.definition.catalogId,
      components: [{ id: "root", component: "CodeSample", ...props }],
    },
  };
}

mount(() => (
  <View class="flex-1 gap-2 bg-background p-4">
    <GenUiSurface itemKey="valid" catalogRegistry={registry} projection={{ rev: rev(), acceptedActions: [] }}
      surface={surface(`valid.r${rev()}`, {
        sourceCode: `let revision = ${rev()};`,
        "@accessibility": { label: "Rust sample", description: "Declares a variable" },
      })} />
    <GenUiSurface itemKey="malformed" catalogRegistry={registry} projection={{ rev: 1, acceptedActions: [] }}
      surface={surface("malformed.r1", { codeLanguage: "rust" })} />
    <Text testID="revise" onPress={() => rev.set(2)}>Revise</Text>
  </View>
));
