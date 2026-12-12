import { expect, open, test } from "nsh/test";

test("both bundled fonts register and the UI and code keep separate fallback stacks", async () => {
  const app = await open("./TypeFixture.tsx");
  await app.waitFor("text:Inter / JetBrains Mono");
  expect(app.spanStyle("text:审阅变更，确认后再提交。Review changes.")?.fontFamily).toContain("Inter");
  expect(app.spanStyle("text:审阅变更，确认后再提交。Review changes.")?.fontFamily).toContain("PingFang");
  expect(app.spanStyle("text:const total = 1_024")?.fontFamily).toContain("JetBrains Mono");
  expect(app.layout("id:mark")?.width).toBe(22);
});

test("phone layouts keep the initial labels readable and buttons named", async () => {
  const app = await open("./App.tsx", { width: 390, height: 844 });
  expect(parseInt(app.texts().find(t => t.endsWith("%")) ?? "") >= 90).toBe(true);
  expect(app.accessibility("id:flow-fit")?.label).toBe("Fit");
  await app.press("id:whiteboard");
  expect(parseInt(app.texts().find(t => t.endsWith("%")) ?? "") >= 95).toBe(true);
  await app.press("label:Pen");
  expect(app.shows("id:board-ink")).toBe(true);
});
