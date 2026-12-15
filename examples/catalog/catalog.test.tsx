import { expect, open, test } from "nsh/test";
import { checkPropNames } from "nsh-gen-ui/testkit";
import { standardDefinition } from "nsh-gen-ui/testkit/standard";
import definition from "../../src/catalog.json";

for (const colorScheme of ["light", "dark"] as const) {
  test("the model-facing catalog exposes only a passive sample in " + colorScheme, async () => {
    expect(checkPropNames([definition])).toEqual([]);
    expect(Object.keys(definition.components)).toEqual(["CodeSample"]);
    const app = await open("./App.tsx", { colorScheme });
    await app.waitFor("id:a2ui-sample-root-code");
    expect(app.shows("text:AI code sample")).toBe(true);
    expect(app.viewStyle("id:a2ui-sample-root")?.backgroundColor).toBe(
      colorScheme === "dark" ? "#26223dff" : "#f2efffff",
    );
  });
}

test("prop names agree with the installed standard catalog", () => {
  expect(checkPropNames([standardDefinition, definition])).toEqual([]);
});

for (const colorScheme of ["light", "dark"] as const) {
  test("malformed samples fail closed while a valid sample keeps accessibility, copy and revisions in " + colorScheme, async () => {
    const app = await open("./leaf.fixture.tsx", { colorScheme });
    await app.waitFor("text:let revision = 1;");
    expect(app.accessibility("id:a2ui-valid-root")?.label).toBe("Rust sample");
    expect(app.accessibility("id:a2ui-valid-root")?.description).toBe("Declares a variable");
    expect(app.shows("id:a2ui-malformed-root")).toBe(false);
    expect(app.shows("id:a2ui-empty-root")).toBe(false);
    expect(app.shows("id:a2ui-badlang-root")).toBe(false);
    expect(app.texts().some(text => text.includes("CodeSample needs sourceCode"))).toBe(true);
    expect(app.texts().some(text => text.includes("CodeSample codeLanguage must be a non-empty string"))).toBe(true);
    await app.press("id:a2ui-valid-root-copy");
    await app.waitFor("text:Copied");
    expect(app.shows("text:copied:let revision = 1;")).toBe(true);
    await app.press("id:revise");
    await app.waitFor("text:let revision = 2;");
    await app.press("id:a2ui-valid-root-copy");
    await app.waitFor("text:copied:let revision = 2;");
  });
}
