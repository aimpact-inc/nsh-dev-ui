import { mount, setTheme, View } from "nsh";
import { Button } from "nsh/base";
import { Banner, DevText as Text, LineChart } from "dev-ui";
import { mergeTokens } from "dev-ui/themes";
import { choices, tide } from "./brand.ts";

setTheme(choices[0].theme);
mount(() => (
  <View class="flex-1 gap-4 bg-background p-4">
    <LineChart testID="trend" labels={["Mon", "Tue"]} series={[
      { id: "a", label: "Reports", values: [8, 11] },
      { id: "b", label: "Reviews", values: [6, 12] },
      { id: "c", label: "Manual", color: "#ab6810", values: [4, 5] },
    ]} />
    <Banner tone="blue" title="Report" message="Updates on save" />
    <Button testID="custom" onPress={() => setTheme({ cssVars: mergeTokens(tide, {
      theme: { "banner-blue": "var(--primary)" },
    }) })}><Text>Host only</Text></Button>
    <Button testID="official" onPress={() => setTheme(choices[0].theme)}><Text>Preset</Text></Button>
  </View>
));
