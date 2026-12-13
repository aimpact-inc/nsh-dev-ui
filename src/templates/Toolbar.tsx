import { Button } from "nsh/base";
import { Icon, type IconName } from "nsh-design/icons";
import { Text } from "nsh-design/typography";
import { IconButton } from "../parts.tsx";

export const labels = { fit: "Fit", zoomIn: "Zoom in", zoomOut: "Zoom out" };

export function Action(p: {
  id: string; text: string; icon: IconName; onPress: () => void;
  disabled?: boolean; active?: boolean; primary?: boolean; compact?: boolean;
}) {
  const color = () => p.primary ? "text-primary-foreground" : p.active ? "text-primary" : "text-foreground";
  return (
    <If when={p.compact} else={
      <Button testID={p.id} onPress={p.onPress} disabled={p.disabled} selected={p.active}
        accessibilityLabel={p.text}
        class={`min-h-10 flex-row items-center justify-center gap-2 rounded-lg px-3 focus-visible:ring-2 disabled:opacity-40 ${p.primary ? "bg-primary hover:opacity-90" : "hover:bg-muted selected:bg-primary/10"}`}>
        <Icon name={p.icon} class={color()} />
        <Text class={"text-sm font-medium " + color()}>{p.text}</Text>
      </Button>
    }>
      <IconButton testID={p.id} icon={p.icon} label={p.text} disabled={p.disabled}
        active={p.active} onPress={p.onPress} compact />
    </If>
  );
}
