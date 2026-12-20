import { mount, signal, Text, View } from "nsh";
import { HybridCatalogRegistry } from "nsh-gen-ui";
import { devCatalog } from "dev-ui/catalog";
import { Block, type Props } from "./blocks.tsx";

const copied = signal("");
const registry = new HybridCatalogRegistry().registerLeafCatalog(devCatalog({
  sampleLabel: "AI code sample",
  copy: {
    label: "Copy",
    copied: "Copied",
    failed: "Failed",
    write(text) {
      copied.set(text);
    },
  },
}));
const rev = signal(1);
const shown = signal(true);
const rejected: readonly [string, Props][] = [
  ["malformed", { codeLanguage: "rust" }],
  ["empty", { sourceCode: "" }],
  ["badlang", { sourceCode: "let ok = 1;", codeLanguage: "" }],
  ["longlang", { sourceCode: "let ok = 1;", codeLanguage: "x".repeat(65) }],
  ["over", { sourceCode: "x".repeat(65537) }],
  ["number", { sourceCode: 42 }],
  ["runnable", { sourceCode: "let ok = 1;", run: true }],
];

mount(() => (
  <View class="flex-1 gap-2 bg-background p-4">
    <If when={shown()}>
      <Block item="valid" component="CodeSample" registry={registry} rev={rev()} props={{
        sourceCode: `let revision = ${rev()};`,
        codeLanguage: "rust",
        "@accessibility": { label: "Rust sample", description: "Declares a variable" },
      }} />
    </If>
    <Text testID="copied-value">{copied() ? "copied:" + copied() : ""}</Text>
    <Text testID="revise" onPress={() => rev.set(2)}>Revise</Text>
    <Text testID="toggle" onPress={() => shown.set(!shown())}>Toggle</Text>
    <Each of={rejected} key={entry => entry[0]}>
      {entry => <Block item={entry()[0]} component="CodeSample" registry={registry} props={entry()[1]} />}
    </Each>
    <Block item="lang" component="CodeSample" registry={registry} props={{ sourceCode: "SELECT 1;", codeLanguage: "x".repeat(64) }} />
    <Block item="max" component="CodeSample" registry={registry} props={{ sourceCode: "x".repeat(65536) }} />
    {/* 65,536 code points: the emoji is two UTF-16 units, so the JS string length is 65,537. */}
    <Block item="astral" component="CodeSample" registry={registry} props={{ sourceCode: "😀" + "x".repeat(65535) }} />
  </View>
));
