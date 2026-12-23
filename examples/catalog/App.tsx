import { mount, View } from "nsh";
import { GenUiSurface, HybridCatalogRegistry, type CreateSurfaceMessage } from "nsh-gen-ui";
import { DEV_CATALOG_ID, devCatalog } from "dev-ui/catalog";

const catalog = devCatalog({ sampleLabel: "AI code sample" });
const registry = new HybridCatalogRegistry().registerLeafCatalog(catalog);
const surface: CreateSurfaceMessage = {
  version: "1.0",
  createSurface: {
    surfaceId: "sample.r1", catalogId: DEV_CATALOG_ID,
    components: [{
      id: "root", component: "CodeSample", codeLanguage: "rust",
      sourceCode: "fn main() {\n    println!(\"Hello, NSH!\");\n}",
    }],
    dataModel: { bindings: {}, status: {}, ui: {} },
  },
};

mount(() => (
  <View class="flex-1 bg-background p-4">
    <GenUiSurface botId="demo" itemKey="sample" surface={surface} projection={{ rev: 1, acceptedActions: [] }}
      catalogRegistry={registry} onDiagnostic={diagnostic => console.warn(diagnostic)} />
  </View>
));
