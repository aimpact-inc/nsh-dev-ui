import { expect, open, test } from "nsh/test";
import { checkPropNames } from "nsh-gen-ui/testkit";
import { standardDefinition } from "nsh-gen-ui/testkit/standard";
import definition from "../../src/catalog.json";

test("the model-facing catalog exposes only a passive sample", async () => {
  expect(checkPropNames([definition])).toEqual([]);
  expect(Object.keys(definition.components)).toEqual(["CodeSample"]);
  const app = await open("./App.tsx");
  await app.waitFor("id:a2ui-sample-root-code");
  expect(app.shows("text:AI code sample")).toBe(true);
});

test("prop names agree with the installed standard catalog", () => {
  expect(checkPropNames([standardDefinition, definition])).toEqual([]);
});

test("a malformed sample fails alone while the other keeps its accessibility and revisions", async () => {
  const app = await open("./leaf.fixture.tsx");
  await app.waitFor("text:let revision = 1;");
  expect(app.accessibility("id:a2ui-valid-root")?.label).toBe("Rust sample");
  expect(app.accessibility("id:a2ui-valid-root")?.description).toBe("Declares a variable");
  expect(app.shows("id:a2ui-malformed-root")).toBe(false);
  expect(app.texts().some(text => text.includes("CodeSample needs sourceCode"))).toBe(true);
  await app.press("id:revise");
  await app.waitFor("text:let revision = 2;");
});
