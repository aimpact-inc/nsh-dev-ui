import { expect, open, test, type App, type LayoutTreeNode } from "nsh/test";

const fixture = () => open("./metric-cards.fixture.tsx", { width: 900, height: 4000 });

// Trend lines draw on 48-point canvases; the arrow icons draw on smaller ones.
function trendLines(app: App, testID: string) {
  const find = (nodes: readonly LayoutTreeNode[]): LayoutTreeNode | undefined => {
    for (const node of nodes) {
      if (node.testID === testID) return node;
      const hit = find(node.children);
      if (hit) return hit;
    }
    return undefined;
  };
  const count = (node: LayoutTreeNode): number =>
    (node.type === "canvas" && Math.round(node.frame.height) === 48 ? 1 : 0) + node.children.reduce((n, child) => n + count(child), 0);
  const block = find(app.layoutTree());
  return block ? count(block) : -1;
}

test("metric cards show the value alone without samples and add the trend line with them", async () => {
  const app = await fixture();
  await app.waitFor("id:a2ui-minimal-root");
  expect(app.shows("id:a2ui-minimal-root >> text:Revenue")).toBe(true);
  expect(app.shows("id:a2ui-minimal-root >> text:$1.2M")).toBe(true);
  expect(trendLines(app, "a2ui-minimal-root")).toBe(0);

  expect(app.shows("id:a2ui-trend-root >> text:vs last quarter")).toBe(true);
  expect(app.shows("id:a2ui-trend-root >> text:Source: plugin")).toBe(true);
  expect(app.shows("id:a2ui-trend-root >> text:+12%")).toBe(true);
  expect(app.shows("id:a2ui-trend-root >> text:-0.4%")).toBe(true);
  expect(trendLines(app, "a2ui-trend-root")).toBe(2);
});

test("metric cards accept every field at its upper bound", async () => {
  const app = await fixture();
  await app.waitFor("id:a2ui-largest-root");
  expect(app.shows("id:a2ui-largest-fallback")).toBe(false);
  expect(app.shows("id:a2ui-largest-root >> text:" + "v".repeat(64))).toBe(true);
  expect(app.shows("id:a2ui-largest-root >> text:" + "c".repeat(128))).toBe(true);
  expect(trendLines(app, "a2ui-largest-root")).toBe(8);
});

test("metric cards that break a bound, a type or a cross-field rule fall back alone", async () => {
  const app = await fixture();
  await app.waitFor("id:a2ui-periods-root-fallback");
  const failures: readonly [string, string][] = [
    ["missing", "/stats is required"],
    ["empty", "/stats needs at least 1 item"],
    ["nine", "/stats allows at most 8 items"],
    ["single", "/stats/0/values needs at least 2 items"],
    ["sixtyfive", "/stats/0/values allows at most 64 items"],
    ["text", "/stats/0/values/1 must be a number"],
    ["number", "/stats/0/value must be a string"],
    ["blank", "/stats/0/value needs at least 1 character"],
    ["direction", "/stats/0/trend must be one of up, down"],
    ["label", "/stats/0/label allows at most 128 characters"],
    ["compare", "/compare allows at most 128 characters"],
    ["duplicate", "/stats/2/id repeats an earlier id"],
    ["verified", "/stats/0/verified is not allowed"],
    ["periods", "/periods is not allowed"],
  ];
  for (const [item, reason] of failures) {
    expect(app.shows(`id:a2ui-${item}-root`)).toBe(false);
    expect(app.shows(`id:a2ui-${item}-root-fallback`)).toBe(true);
    expect(app.texts()).toContain("MetricCards: " + reason);
  }
  // The neighbouring blocks still render.
  expect(app.shows("id:a2ui-minimal-root >> text:$1.2M")).toBe(true);
  expect(app.shows("id:a2ui-largest-root")).toBe(true);
});

test("metric cards mount again cleanly", async () => {
  const app = await fixture();
  await app.waitFor("id:a2ui-trend-root");
  for (let round = 0; round < 3; round++) {
    await app.press("id:toggle");
    expect(app.shows("id:a2ui-minimal-root")).toBe(false);
    expect(app.shows("id:a2ui-trend-root")).toBe(false);
    expect(app.texts()).not.toContain("vs last quarter");
    await app.press("id:toggle");
    await app.waitFor("id:a2ui-trend-root");
    expect(app.count("text:vs last quarter")).toBe(1);
    expect(app.count("text:$1.2M")).toBe(2);
    expect(trendLines(app, "a2ui-trend-root")).toBe(2);
  }
});
