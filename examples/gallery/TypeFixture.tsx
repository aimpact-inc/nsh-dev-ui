import { mount, signal, View } from "nsh";
import { DevText, Icon, loadDevFonts } from "dev-ui";

function TypeFixture() {
  const families = signal("");
  loadDevFonts().then(names => families.set(names.join(" / ")), error => families.set(String(error)));
  return (
    <View class="flex-1 gap-4 bg-card p-6">
      <View class="flex-row items-center gap-3">
        <Icon name="workflow" testID="mark" size={22} class="text-primary" />
        <DevText class="text-xl font-semibold text-foreground">工作流与白板 · Workflow</DevText>
      </View>
      <DevText testID="sample-body" class="text-sm text-foreground">审阅变更，确认后再提交。Review changes.</DevText>
      <DevText testID="sample-code" class="font-mono text-sm text-foreground">const total = 1_024</DevText>
      <DevText class="text-sm text-muted-foreground">{families()}</DevText>
    </View>
  );
}
mount(TypeFixture);
