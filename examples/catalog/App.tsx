import { mount, View } from "nsh";
import { CatalogRegistry, GenUiItem, GenUiRenderer } from "nsh-gen-ui";
import { devCatalog } from "dev-ui/catalog";

const registry = new CatalogRegistry();
const catalog = devCatalog({ sampleLabel: "AI code sample" });
registry.register(catalog);
const renderer = new GenUiRenderer({
  registry,
  profile: true,
  diagnostics: diagnostic => console.warn(diagnostic),
  source: {
    read: async () => ({
      kind: "surface", rev: 1,
      createSurface: {
        version: "1.0",
        createSurface: {
          surfaceId: "sample.r1", catalogId: catalog.definition.catalogId,
          components: [{
            id: "root", component: "CodeSample", codeLanguage: "rust",
            sourceCode: "fn main() {\n    println!(\"Hello, NSH!\");\n}",
          }],
          dataModel: { bindings: {}, status: {}, ui: {} },
        },
      },
    }),
    act: async () => {},
    retryBlock: async () => {},
  },
});

mount(() => (
  <View class="flex-1 bg-background p-4">
    <GenUiItem renderer={renderer} botId="demo" itemKey="sample" projection={() => ({ rev: 1, acceptedActions: [] })} />
  </View>
));
