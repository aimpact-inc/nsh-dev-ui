import { mount, signal, Text, View } from "nsh";
import { HybridCatalogRegistry } from "nsh-gen-ui";
import { devCatalog } from "dev-ui/catalog";
import { Block, type Props } from "./blocks.tsx";

const registry = new HybridCatalogRegistry().registerLeafCatalog(devCatalog({ sampleLabel: "AI code sample" }));
const shown = signal(true);
const row = (id: string, more: Props = {}) => ({ id, label: "Row " + id, ...more });
const section = (id: string, rows: readonly Props[], more: Props = {}) => ({ id, label: "Section " + id, rows, ...more });

const renewals = {
  title: "Renewals",
  kind: "Contracts",
  sections: [
    section("due", [
      row("acme", { label: "Acme Corp", detail: "Renews 2027-01-15", value: "$48,000", tags: ["Urgent", "Legal review"] }),
      row("initech", { label: "Initech", value: "$9,500" }),
    ], { label: "Due this month" }),
    // Row IDs need only be unique within their own section.
    section("later", [row("acme", { label: "Globex", value: "$12,000", tags: ["Low"] })], { label: "Later", collapsed: true }),
  ],
};
const largest = {
  title: "t".repeat(512),
  kind: "k".repeat(64),
  sections: Array.from({ length: 12 }, (_, i) => section("s".repeat(63) + i.toString(16), i === 0
    ? Array.from({ length: 32 }, (_, j) => row("r" + j, j === 0
      ? { label: "l".repeat(128), detail: "d".repeat(256), value: "v".repeat(256), tags: Array.from({ length: 8 }, (_, k) => "g".repeat(47) + k) }
      : {}))
    : [row("only")], { label: i === 0 ? "x".repeat(128) : "Section " + i, collapsed: i > 0 })),
};
const rejected: readonly [string, Props][] = [
  ["missing", { sections: [section("a", [row("a")])] }],
  ["untitled", { title: "", sections: [section("a", [row("a")])] }],
  ["nosections", { title: "Empty", sections: [] }],
  ["thirteen", { title: "Many", sections: Array.from({ length: 13 }, (_, i) => section("s" + i, [row("a")])) }],
  ["norows", { title: "Empty", sections: [section("a", [])] }],
  ["rows", { title: "Many", sections: [section("a", Array.from({ length: 33 }, (_, i) => row("r" + i)))] }],
  ["tags", { title: "Tags", sections: [section("a", [row("a", { tags: Array.from({ length: 9 }, (_, i) => "t" + i) })])] }],
  ["blanktag", { title: "Tags", sections: [section("a", [row("a", { tags: [""] })])] }],
  ["kind", { title: "Kind", kind: "k".repeat(65), sections: [section("a", [row("a")])] }],
  ["collapsed", { title: "Typed", sections: [section("a", [row("a")], { collapsed: "yes" })] }],
  ["sameSection", { title: "Twice", sections: [section("a", [row("a")]), section("a", [row("b")])] }],
  ["sameRow", { title: "Twice", sections: [section("a", [row("a"), row("b")]), section("b", [row("x"), row("x")])] }],
  ["select", { title: "Choice", sections: [section("a", [row("a", { select: { value: "x", options: [{ id: "x", label: "X" }] } })])] }],
  ["copy", { title: "Copy", copy: { label: "Copy" }, sections: [section("a", [row("a")])] }],
];

mount(() => (
  <View class="flex-1 gap-2 bg-background p-4">
    <Text testID="toggle" onPress={() => shown.set(!shown())}>Toggle</Text>
    <If when={shown()}>
      <Block item="minimal" component="StructuredDetails" registry={registry}
        props={{ title: "Case", sections: [{ id: "facts", label: "Facts", rows: [{ id: "court", label: "Court" }] }] }} />
      <Block item="renewals" component="StructuredDetails" registry={registry} props={renewals} />
    </If>
    <Block item="largest" component="StructuredDetails" registry={registry} props={largest} />
    <Each of={rejected} key={entry => entry[0]}>
      {entry => <Block item={entry()[0]} component="StructuredDetails" registry={registry} props={entry()[1]} />}
    </Each>
  </View>
));
