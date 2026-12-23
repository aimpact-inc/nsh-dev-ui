import { Text } from "nsh";
import { GenUiSurface, type CreateSurfaceMessage, type HybridCatalogRegistry } from "nsh-gen-ui";
import { DEV_CATALOG_ID } from "dev-ui/catalog";

export type Props = Record<string, unknown>;

/** One model-produced block. A block that fails shows its error where the host shows its fallback. */
export function Block(p: { item: string; component: string; props: Props; registry: HybridCatalogRegistry; rev?: number }) {
  const rev = () => p.rev ?? 1;
  const surface = (): CreateSurfaceMessage => ({
    version: "1.0",
    createSurface: {
      surfaceId: `${p.item}.r${rev()}`, catalogId: DEV_CATALOG_ID,
      components: [{ id: "root", component: p.component, ...p.props }],
    },
  });
  return (
    <GenUiSurface itemKey={p.item} catalogRegistry={p.registry} projection={{ rev: rev(), acceptedActions: [] }} surface={surface()}
      renderFallback={failure => <Text testID={failure.testId + "-fallback"} class="text-xs text-muted-foreground">{failure.error}</Text>} />
  );
}
