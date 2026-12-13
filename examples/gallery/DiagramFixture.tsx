import { mount, signal, View } from "nsh";
import { Button } from "nsh/base";
import { DevText, Diagram, type BoardViewport, type Connection, type DiagramNode } from "dev-ui";

interface Box extends DiagramNode { group?: boolean }

const nodes: Box[] = [
  { id: "core", group: true, selectable: false, title: "Core", x: 0, y: 0, width: 440, height: 150 },
  { id: "rules", title: "Rules", caption: "3.1k lines", x: 16, y: 40, width: 190, height: 90 },
  { id: "model", title: "Model", caption: "12k lines", x: 222, y: 40, width: 202, height: 60 },
  { id: "web", title: "Web", caption: "18k lines", x: 520, y: 290, width: 150, height: 70 },
  { id: "far", title: "Archive", caption: "Cold storage", x: 40, y: 900, width: 260, height: 44 },
];
const edges: Connection[] = [
  { id: "imports", from: "web", to: "core", width: 5, label: { text: "48 imports", x: 548, y: 180, width: 94, height: 20 },
    points: [{ x: 595, y: 290 }, { x: 595, y: 75 }, { x: 440, y: 75 }] },
  { id: "undeclared", from: "core", to: "far", width: 1.5, dashed: true, tone: "destructive", arrows: "both",
    points: [{ x: 170, y: 150 }, { x: 170, y: 900 }] },
  { from: "rules", to: "web", dimmed: true, arrows: "none" },
];

function DiagramFixture() {
  const picked = signal("none");
  const narrow = signal(false);
  const viewport = signal<BoardViewport>({ x: 0, y: 0, zoom: 1 });
  return (
    <View class="flex-1 bg-background">
      <DevText testID="state">{picked() + " at " + Math.round(viewport().x) + "," + Math.round(viewport().y)}</DevText>
      <Button testID="resize" onPress={() => narrow.set(!narrow())}><DevText>Resize</DevText></Button>
      <View class={narrow() ? "w-96 flex-1" : "flex-1"}><Diagram testID="map" nodes={nodes} edges={edges.map(edge => ({ ...edge, active: edge.id === picked() }))}
        selected={picked()} onSelect={picked.set} onSelectEdge={picked.set} onSurfacePress={() => picked.set("none")}
        onViewportChange={viewport.set} wheel="pan" readableZoom={0.8} fitKey="first"
        labels={{ zoomIn: "Zoom in", zoomOut: "Zoom out", fit: "Fit" }}
        renderNode={(node, { selected }) => (
          <View class={"flex-1 rounded-lg border p-3 " + (node().group ? "border-border bg-muted"
            : selected() ? "border-primary bg-card" : "border-border bg-card")}>
            <DevText class="text-sm font-semibold text-foreground">{node().title}</DevText>
            <If when={node().caption}><DevText class="text-xs text-muted-foreground">{node().caption}</DevText></If>
          </View>
        )} /></View>
    </View>
  );
}
mount(DiagramFixture);
