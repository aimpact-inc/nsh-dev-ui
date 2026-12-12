import { mount, signal, View, windowSize } from "nsh";
import { Button } from "nsh/base";
import { DevText, Workflow, type BoardViewport } from "dev-ui";

function BoardFixture() {
  const distance = signal(2_000);
  const shown = signal(true);
  const saved = signal<BoardViewport | undefined>(undefined);
  const viewport = signal<BoardViewport>({ x: 0, y: 0, zoom: 1 });
  const inside = () => viewport().x >= 0 &&
    viewport().x + (distance() + 188) * viewport().zoom <= windowSize().width;
  return (
    <View class="flex-1">
      <DevText>{inside() ? "Inside" : "Clipped"}</DevText>
      <Button accessibilityLabel="Toggle graph" onPress={() => {
        if (shown()) saved.set(viewport());
        shown.set(!shown());
      }}><DevText>{shown() ? "Hide graph" : "Restore graph"}</DevText></Button>
      <If when={shown()}>
        <Workflow testID="graph" labels={{ zoomIn: "Plus", zoomOut: "Minus", fit: "Fit" }}
          nodes={[
            { id: "first", x: 0, y: 0, state: "completed", title: "Start", caption: "First" },
            { id: "last", x: distance(), y: 0, state: "queued", title: "Finish", caption: "Last" },
          ]}
          edges={[{ from: "first", to: "last" }]} onSelect={() => distance.set(50_000)}
          fitKey={saved() ?? String(distance())} onViewportChange={viewport.set} />
      </If>
    </View>
  );
}
mount(BoardFixture);
