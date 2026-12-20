import { expect, open, test } from "nsh/test";

const fixture = () => open("./structured-details.fixture.tsx", { width: 900, height: 6000 });

test("structured details show rows, values and tags and fold sections for reading", async () => {
  const app = await fixture();
  await app.waitFor("id:a2ui-renewals-root");
  const block = "id:a2ui-renewals-root >> ";
  expect(app.shows(block + "text:Renewals")).toBe(true);
  expect(app.shows(block + "text:Contracts")).toBe(true);
  expect(app.shows(block + "text:Acme Corp")).toBe(true);
  expect(app.shows(block + "text:Renews 2027-01-15")).toBe(true);
  expect(app.shows(block + "text:$48,000")).toBe(true);
  expect(app.shows(block + "text:Urgent")).toBe(true);
  expect(app.shows(block + "text:Legal review")).toBe(true);
  // A section the model marks collapsed starts folded.
  expect(app.shows(block + "text:Globex")).toBe(false);
  expect(app.accessibility(block + "label:Later")?.expanded).toBe(false);

  await app.press(block + "label:Later");
  expect(app.shows(block + "text:Globex")).toBe(true);
  expect(app.shows(block + "text:Low")).toBe(true);
  expect(app.accessibility(block + "label:Later")?.expanded).toBe(true);
  await app.press(block + "label:Due this month");
  expect(app.shows(block + "text:Acme Corp")).toBe(false);

  expect(app.shows("id:a2ui-minimal-root >> text:Court")).toBe(true);
});

test("structured details accept every list and field at its upper bound", async () => {
  const app = await fixture();
  await app.waitFor("id:a2ui-largest-root");
  expect(app.shows("id:a2ui-largest-fallback")).toBe(false);
  const block = "id:a2ui-largest-root >> ";
  expect(app.shows(block + "text:" + "v".repeat(256))).toBe(true);
  expect(app.shows(block + "text:" + "g".repeat(47) + "7")).toBe(true);
  expect(app.shows(block + "text:Row r31")).toBe(true);
  expect(app.count(block + "label:Section 11")).toBe(1);
});

test("structured details that break a bound, a type or a cross-field rule fall back alone", async () => {
  const app = await fixture();
  await app.waitFor("id:a2ui-copy-root-fallback");
  const failures: readonly [string, string][] = [
    ["missing", "/title is required"],
    ["untitled", "/title needs at least 1 character"],
    ["nosections", "/sections needs at least 1 item"],
    ["thirteen", "/sections allows at most 12 items"],
    ["norows", "/sections/0/rows needs at least 1 item"],
    ["rows", "/sections/0/rows allows at most 32 items"],
    ["tags", "/sections/0/rows/0/tags allows at most 8 items"],
    ["blanktag", "/sections/0/rows/0/tags/0 needs at least 1 character"],
    ["kind", "/kind allows at most 64 characters"],
    ["collapsed", "/sections/0/collapsed must be a boolean"],
    ["sameSection", "/sections/1/id repeats an earlier id"],
    ["sameRow", "/sections/1/rows/1/id repeats an earlier id"],
    ["select", "/sections/0/rows/0/select is not allowed"],
    ["copy", "/copy is not allowed"],
  ];
  for (const [item, reason] of failures) {
    expect(app.shows(`id:a2ui-${item}-root`)).toBe(false);
    expect(app.shows(`id:a2ui-${item}-root-fallback`)).toBe(true);
    expect(app.texts()).toContain("StructuredDetails: " + reason);
  }
  expect(app.shows("id:a2ui-renewals-root >> text:Acme Corp")).toBe(true);
});

test("structured details forget their folding when they mount again", async () => {
  const app = await fixture();
  await app.waitFor("id:a2ui-renewals-root");
  const block = "id:a2ui-renewals-root >> ";
  for (let round = 0; round < 3; round++) {
    await app.press(block + "label:Later");
    await app.press(block + "label:Due this month");
    expect(app.shows(block + "text:Globex")).toBe(true);
    expect(app.shows(block + "text:Acme Corp")).toBe(false);
    await app.press("id:toggle");
    expect(app.shows("id:a2ui-renewals-root")).toBe(false);
    await app.press("id:toggle");
    await app.waitFor("id:a2ui-renewals-root");
    expect(app.shows(block + "text:Acme Corp")).toBe(true);
    expect(app.shows(block + "text:Globex")).toBe(false);
    expect(app.count("text:Renewals")).toBe(1);
  }
});
