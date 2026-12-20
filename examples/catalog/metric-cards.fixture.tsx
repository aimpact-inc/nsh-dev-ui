import { mount, signal, Text, View } from "nsh";
import { HybridCatalogRegistry } from "nsh-gen-ui";
import { devCatalog } from "dev-ui/catalog";
import { Block, type Props } from "./blocks.tsx";

const registry = new HybridCatalogRegistry().registerLeafCatalog(devCatalog({ sampleLabel: "AI code sample" }));
const shown = signal(true);
const samples = (count: number) => Array.from({ length: count }, (_, i) => (i * 7) % 11);
const stat = (id: string, more: Props = {}) => ({ id, label: "Metric " + id, value: "1", ...more });

const largest = {
  compare: "c".repeat(128),
  stats: Array.from({ length: 8 }, (_, i) => ({
    id: "m".repeat(63) + i,
    label: i === 0 ? "l".repeat(128) : "Metric " + i,
    detail: i === 0 ? "d".repeat(128) : "Source: plugin",
    value: i === 0 ? "v".repeat(64) : String(i * 10),
    delta: i === 0 ? "+".repeat(64) : i + "%",
    trend: i % 2 ? "down" : "up",
    values: samples(i === 0 ? 64 : 2),
  })),
};
const rejected: readonly [string, Props][] = [
  ["missing", {}],
  ["empty", { stats: [] }],
  ["nine", { stats: Array.from({ length: 9 }, (_, i) => stat("s" + i)) }],
  ["single", { stats: [stat("a", { values: [3] })] }],
  ["sixtyfive", { stats: [stat("a", { values: samples(65) })] }],
  ["text", { stats: [stat("a", { values: [1, "2"] })] }],
  ["number", { stats: [stat("a", { value: 12 })] }],
  ["blank", { stats: [stat("a", { value: "" })] }],
  ["direction", { stats: [stat("a", { trend: "flat" })] }],
  ["label", { stats: [stat("a", { label: "x".repeat(129) })] }],
  ["compare", { compare: "c".repeat(129), stats: [stat("a")] }],
  ["duplicate", { stats: [stat("a"), stat("b"), stat("a")] }],
  ["verified", { stats: [stat("a", { verified: true })] }],
  ["periods", { stats: [stat("a")], periods: [{ id: "week", label: "7 days" }] }],
];

mount(() => (
  <View class="flex-1 gap-2 bg-background p-4">
    <Text testID="toggle" onPress={() => shown.set(!shown())}>Toggle</Text>
    <If when={shown()}>
      <Block item="minimal" component="MetricCards" registry={registry}
        props={{ stats: [{ id: "revenue", label: "Revenue", value: "$1.2M" }] }} />
      <Block item="trend" component="MetricCards" registry={registry} props={{
        compare: "vs last quarter",
        stats: [
          { id: "revenue", label: "Revenue", detail: "Source: plugin", value: "$1.2M", delta: "+12%", trend: "up", values: [3, 5] },
          { id: "churn", label: "Churn", value: "2.1%", delta: "-0.4%", trend: "down", values: [4, 3, 2] },
        ],
      }} />
    </If>
    <Block item="largest" component="MetricCards" registry={registry} props={largest} />
    <Each of={rejected} key={entry => entry[0]}>
      {entry => <Block item={entry()[0]} component="MetricCards" registry={registry} props={entry()[1]} />}
    </Each>
  </View>
));
