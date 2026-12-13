import { expect, open, test } from "nsh/test";
import { standardCatalog } from "nsh-gen-ui/standard";
import { checkPropNames, type CatalogDocument } from "nsh-gen-ui/testkit";
import definition from "../../src/catalog.json";

test("the model-facing catalog exposes only a passive sample", async () => {
  expect(checkPropNames([definition])).toEqual([]);
  expect(Object.keys(definition.components)).toEqual(["CodeSample"]);
  const app = await open("./App.tsx");
  await app.waitFor("id:a2ui-sample-root-code");
  expect(app.shows("text:AI code sample")).toBe(true);
});


test("prop names agree with the installed standard catalog", () => {
  const standard = standardCatalog({
    strings: {
      noValue: "No value", aiInterpretation: "AI interpretation", dataAsOf: date => date,
      status: { ready: "Ready", partial: "Partial", failed: "Failed", degraded: "Degraded", empty: "Empty" },
      blockFailed: "Failed", blockDegraded: "Incomplete", retry: "Retry", cancel: "Cancel", upgradeRequired: "Update",
    },
    openLink: () => {},
  });
  expect(checkPropNames([standard.definition as CatalogDocument, definition])).toEqual([]);
});
