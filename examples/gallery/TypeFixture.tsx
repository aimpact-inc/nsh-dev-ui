import { mount, setTheme, View, windowSize } from "nsh";
import { devTheme } from "dev-ui/themes";
import { TypeSpecimen } from "./Symbols.tsx";

function TypeFixture() {
  return (
    <View class={`flex-1 justify-center bg-background ${windowSize().width > 600 ? "p-8" : "p-3"}`}>
      <TypeSpecimen />
    </View>
  );
}
setTheme(devTheme("soft"));
mount(TypeFixture);
