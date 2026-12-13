import { expect, open, test } from "nsh/test";
import { boardTokens } from "dev-ui/themes";
import { tide } from "./brand.ts";

for (const scheme of ["light", "dark"] as const) {
  test("a host brand preserves the workflow decision and whiteboard history in " + scheme, async () => {
    const app = await open("./App.tsx", { width: 1420, height: 1020, colorScheme: scheme });
    const first = "id:board-node-one";
    const added = "id:board-node-note-1";
    const swatch = () => app.viewStyle(first)?.backgroundColor;
    const title = () => app.spanStyle(first + " >> text:Show the smallest useful diff");
    await app.press("id:decision-approve");
    await app.press("id:whiteboard");
    expect(swatch()).toBe(boardTokens.theme["note-lemon"] + "ff");
    await app.type("id:note-text", "Keep the decision");
    await app.press("id:add");
    await app.press("id:styles");
    await app.press("id:style-tide");
    await app.waitUntil(() => swatch() === tide.theme["note-lemon"] + "ff" && title().fontFamily === tide.theme["font-sans"]);
    expect(title().color).toBe(tide.theme["note-foreground"] + "ff");
    expect(app.shows(added)).toBe(true);
    await app.press("id:undo");
    expect(app.shows(added)).toBe(false);
    await app.press("id:styles");
    await app.press("id:style-soft");
    await app.waitUntil(() => swatch() === boardTokens.theme["note-lemon"] + "ff" && !!title().fontFamily?.includes("Inter"));
    await app.press("id:redo");
    expect(app.shows(added)).toBe(true);
    await app.press("id:workflow");
    expect(app.shows("id:decision-approve")).toBe(false);
    await app.press("id:flow-node-send");
    expect(app.shows("text:Posted the review on #128.")).toBe(true);
  });

  test("a preset-free host palette updates chart series and keeps explicit overrides in " + scheme, async () => {
    const app = await open("./brand.fixture.tsx", { width: 720, height: 780, colorScheme: scheme });
    const color = (id: string) => app.viewStyle("id:trend-swatch-" + id)?.backgroundColor;
    const initial = [color("a"), color("b")];
    await app.press("id:custom");
    await app.waitUntil(() => color("a") === tide[scheme].primary + "ff");
    expect(color("b")).toBe(tide[scheme]["chart-2"] + "ff");
    expect(color("c")).toBe("#ab6810ff");
    await app.press("id:official");
    await app.waitUntil(() => color("a") === initial[0]);
    expect([color("a"), color("b"), color("c")]).toEqual([...initial, "#ab6810ff"]);
  });
}
