import { expect, open, test } from "nsh/test";
import { routeDashes, routePath } from "dev-ui";

const size = { width: 900, height: 640 };

test("open a tall diagram at a readable zoom, then fit all of it", async () => {
  const app = await open("./DiagramFixture.tsx", size);
  expect(app.shows("text:80%")).toBe(true);
  // Layout reports the host's size, before the board scales the node around its center.
  const box = (id: string) => app.layout("id:map-" + id)!;
  const centerY = (id: string) => box(id).y + box(id).height / 2;
  expect([box("node-model").width, box("node-model").height]).toEqual([202, 60]);
  expect(app.layout("id:map-node-far")).toBeNull();
  await app.press("id:map-fit");
  expect(app.shows("text:80%")).toBe(false);
  expect([box("node-far").width, box("node-far").height]).toEqual([260, 44]);
  expect(centerY("node-far") < size.height && centerY("group-core") > 0).toBe(true);
});

test("select a node or a routed edge and clear the selection on the surface", async () => {
  const app = await open("./DiagramFixture.tsx", size);
  const pick = () => app.texts().find(text => / at /.test(text))!.split(" at ")[0];
  await app.press("id:map-node-model");
  expect(pick()).toBe("model");
  const surface = app.layout("id:map-surface")!;
  const press = (x: number, y: number) => app.press("id:map-surface", { position: { x: 24 + x * 0.8, y: 24 + y * 0.8 } });
  expect(surface.width).toBe(size.width);
  await press(595, 260);
  expect(pick()).toBe("imports");
  // The group is below the edges and never takes a press.
  await press(170, 400);
  expect(pick()).toBe("undeclared");
  await press(700, 500);
  expect(pick()).toBe("none");
  // The curve cuts this corner, so a press on the bare layout point misses.
  await press(595, 75);
  expect(pick()).toBe("none");
});

test("pan from a fixed node as well as from the surface", async () => {
  const app = await open("./DiagramFixture.tsx", size);
  const before = app.layout("id:map-node-web")!;
  await app.drag("id:map-node-model", { x: 40, y: -25 });
  await app.drag("id:map-surface", { x: 10, y: -5 });
  const after = app.layout("id:map-node-web")!;
  expect([Math.round(after.x - before.x), Math.round(after.y - before.y)]).toEqual([50, -30]);
});

test("a resize frames the opening view again and keeps a view the user moved to", async () => {
  const app = await open("./DiagramFixture.tsx", size);
  const at = () => app.texts().find(text => / at /.test(text));
  await app.press("id:map-fit");
  const fitted = at();
  await app.press("id:resize");
  expect(at()).not.toBe(fitted);
  await app.drag("id:map-surface", { x: 40, y: 30 });
  const moved = at();
  await app.press("id:resize");
  expect(at()).toBe(moved);
});

test("route paths keep straight ends and curve through each inner point", () => {
  expect(routePath([{ x: 0, y: 0 }, { x: 10, y: 0 }])).toBe("M0 0 L10 0");
  expect(routePath([{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 20 }])).toBe("M0 0 L5 0 Q10 0 10 10 L10 20");
  expect(routePath([{ x: 1, y: 1 }])).toBe("");
});

test("where two routes cross, the earlier one has a gap", () => {
  const across = [{ x: 0, y: 50 }, { x: 100, y: 50 }];
  const down = [{ x: 40, y: 0 }, { x: 40, y: 100 }];
  expect(routeDashes([{ points: across }, { points: down }])).toEqual([[36, 8, 56, 100], []]);
  expect(routeDashes([{ points: down }, { points: across }])).toEqual([[46, 8, 46, 100], []]);
  // A dashed route keeps its dashes in step on both sides of the gap.
  const [dashed] = routeDashes([{ points: across, dashed: true }, { points: down }]);
  expect(dashed!.slice(0, 11)).toEqual([6, 4, 6, 4, 6, 4, 6, 8, 2, 4, 6]);
  expect(dashed!.reduce((all, part) => all + part, 0)).toBeGreaterThan(195);
});

test("a gap never cuts the end of a route, and routes that only touch have none", () => {
  const across = [{ x: 0, y: 50 }, { x: 100, y: 50 }];
  const near = [{ x: 92, y: 0 }, { x: 92, y: 100 }];
  const beside = [{ x: 0, y: 60 }, { x: 100, y: 60 }];
  expect(routeDashes([{ points: across }, { points: near }, { points: beside }])).toEqual([[], [56, 8, 36, 100], []]);
  expect(routeDashes([{ points: across, dashed: true }, { points: [] }])).toEqual([[6, 4], []]);
});
