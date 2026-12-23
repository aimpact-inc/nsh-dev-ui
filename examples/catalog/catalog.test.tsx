import { expect, open, test } from "nsh/test";
import { checkPropNames } from "nsh-gen-ui/testkit";
import { standardDefinition } from "nsh-gen-ui/testkit/standard";
import definition from "../../src/catalog.json";

for (const colorScheme of ["light", "dark"] as const) {
  test("the model-facing catalog exposes only passive leaves in " + colorScheme, async () => {
    expect(checkPropNames([definition])).toEqual([]);
    expect(definition.catalogId).toBe("aimpact-inc/nsh-dev-ui/dev/v1");
    expect(Object.keys(definition.components)).toEqual(["CodeSample", "MetricCards", "StructuredDetails"]);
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
    const failures: readonly [string, string][] = [
      ["malformed", "/sourceCode is required"],
      ["empty", "/sourceCode needs at least 1 character"],
      ["badlang", "/codeLanguage needs at least 1 character"],
      ["longlang", "/codeLanguage allows at most 64 characters"],
      ["number", "/sourceCode must be a string"],
      ["runnable", "/run is not allowed"],
    ];
    for (const [item, reason] of failures) {
      expect(app.shows(`id:a2ui-${item}-root`)).toBe(false);
      expect(app.texts()).toContain("CodeSample: " + reason);
    }
    expect(app.shows("id:a2ui-lang-root-code")).toBe(true);
    await app.press("id:a2ui-valid-root-copy");
    await app.waitFor("text:Copied");
    expect(app.shows("text:copied:let revision = 1;")).toBe(true);
    await app.press("id:revise");
    await app.waitFor("text:let revision = 2;");
    await app.press("id:a2ui-valid-root-copy");
    await app.waitFor("text:copied:let revision = 2;");
  });
}

test("a sample reaches 65,536 characters and one more falls back", async () => {
  const app = await open("./leaf.fixture.tsx");
  await app.waitFor("id:a2ui-max-root-code");
  // Characters are code points: this sample's JS length is 65,537 with one emoji.
  expect(app.shows("id:a2ui-astral-root-code")).toBe(true);
  expect(app.shows("id:a2ui-over-root")).toBe(false);
  expect(app.shows("id:a2ui-over-root-fallback")).toBe(true);
  expect(app.texts()).toContain("CodeSample: /sourceCode allows at most 65536 characters");
});

test("a sample mounts again with its copy state reset", async () => {
  const app = await open("./leaf.fixture.tsx");
  await app.waitFor("id:a2ui-valid-root-copy");
  await app.press("id:a2ui-valid-root-copy");
  await app.waitFor("text:Copied");
  await app.press("id:toggle");
  expect(app.shows("id:a2ui-valid-root")).toBe(false);
  await app.press("id:toggle");
  await app.waitFor("id:a2ui-valid-root-copy");
  expect(app.shows("id:a2ui-valid-root-copy >> text:Copy")).toBe(true);
  expect(app.count("text:let revision = 1;")).toBe(1);
});
