import { DevText, Icon, devFonts, iconNames, loadDevFonts } from "dev-ui";
import { devTheme } from "dev-ui/themes";
import { Text, fonts, loadFonts } from "nsh-design/typography";
import { Icon as DesignIcon, iconNames as designNames } from "nsh-design/icons";
import { designTheme } from "nsh-design/themes";
import { expect, open, test } from "nsh/test";

test("the public dev-ui entries reuse a single NSH Design module", () => {
  expect(DevText).toBe(Text);
  expect(devFonts).toBe(fonts);
  expect(loadDevFonts).toBe(loadFonts);
  expect(Icon).toBe(DesignIcon);
  expect(iconNames).toBe(designNames);
  expect(devTheme).toBe(designTheme);
});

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

test("switch style and appearance without remounting the graph or losing the selected step", async () => {
  const app = await open("./App.tsx", {width: 1360, height: 840});
  await app.press("id:flow-node-scan");
  const initial = app.spanStyle("id:workflow >> text:Workflow")?.color;
  for (const name of ["blueprint", "studio", "soft"]) {
    await app.press("id:styles");
    await app.press("id:style-" + name);
    const border = app.spanStyle("id:workflow >> text:Workflow")?.color;
    if (name === "soft") expect(border).toBe(initial);
    else expect(border).not.toBe(initial);
    expect(app.shows("id:decision-approve")).toBe(false);
    await app.press("id:theme");
    expect(app.spanStyle("id:workflow >> text:Workflow")?.color).not.toBe(border);
    await app.press("id:theme");
  }
});

test("keep the status action and progress bar inside the phone card", async () => {
  const app = await open("./App.tsx", {width: 390, height: 844});
  await app.press("id:library");
  await app.type("id:find-component", "StatusPill");
  await app.press("id:pick-StatusPill");
  const card = app.layout("id:sample-StatusPill")!;
  const button = app.layout("label:Open review")!;
  expect(button.x + button.width <= card.x + card.width - 20).toBe(true);
  await app.press("Open review");
  expect(app.shows("text:Review App.tsx")).toBe(true);
});

test("search local vectors, resize a sample and return to the component library", async () => {
  const app = await open("./App.tsx", {width: 390, height: 844});
  await app.press("id:library");
  await app.press("id:type-icons");
  expect(new Set(iconNames()).size).toBe(197);
  expect(iconNames()).toContain("badge-check");
  expect(iconNames()).toContain("folder-git-2");
  await app.waitFor("text:Inter / JetBrains Mono");
  expect(app.shows("id:icon-activity")).toBe(true);
  await app.type("id:icon-query", "file diff");
  expect(app.shows("id:icon-activity")).toBe(false);
  await app.press("id:icon-file-diff");
  await app.press("32");
  expect(app.layout("id:chosen-icon")!.width).toBe(32);
  expect(app.shows('text:<Icon name="file-diff" size={32} />')).toBe(true);
  await app.press("id:group-Data");
  expect(app.shows("id:sample-LineChart")).toBe(true);
  expect(app.shows("id:chosen-icon")).toBe(false);
});
