import { expect, open, test } from "nsh/test";

test("cancel dictation, prevent a failed attachment from sending and retry it", async () => {
  const app = await open("./App.tsx", {width: 1200, height: 1200});
  await app.press("id:library");
  await app.type("Describe a task", "Review this");
  await app.press("Dictate");
  expect(app.value("Describe a task")).toBe("Summarize this review");
  await app.press("Cancel");
  expect(app.value("Describe a task")).toBe("Review this");
  await app.press("Attach");
  expect(app.enabled("Send")).toBe(false);
  await app.submit("Describe a task");
  expect(app.shows("text:Stop")).toBe(false);
  await app.press("Retry");
  expect(app.enabled("Send")).toBe(true);
  await app.submit("Describe a task");
  expect(app.shows("text:Review this")).toBe(true);
  expect(app.shows("text:Stop")).toBe(true);
  await app.press("Stop");
  await app.press("Deep");
  await app.press("High");
  expect(app.shows("text:Deep selected")).toBe(true);
});

test("regenerate, navigate, rate and pause reading a response", async () => {
  const app = await open("./App.tsx", {width: 1000, height: 2400});
  await app.press("id:library");
  await app.press("id:sample-ResponseVersions >> Regenerate");
  expect(app.shows("text:Revision 3")).toBe(true);
  await app.press("Previous response");
  expect(app.shows("text:Reviewed")).toBe(true);
  await app.press("Next response");
  expect(app.enabled("Next response")).toBe(false);
  await app.press("Bad answer");
  await app.press("Too long");
  expect(app.shows("text:Shorter answers requested")).toBe(true);
  await app.press("Listen");
  await app.press("Pause");
  expect(app.shows("text:Listen")).toBe(true);
});

test("retain feedback for a retry and copy the answer without citation numbers", async () => {
  const app = await open("./ConversationFixture.tsx");
  await app.waitFor("text:Rate answer");
  expect(app.enabled("Submit")).toBe(false);
  await app.press("Incorrect");
  await app.press("Too long");
  await app.type("Details", "  Missing tests  ");
  await app.press("Submit");
  await app.waitFor("text:Retry feedback");
  expect(app.value("Details")).toBe("  Missing tests  ");
  await app.press("Submit");
  await app.waitFor("text:long, incorrect / Missing tests");
  await app.press("Copy");
  expect(app.shows("text:One answer.")).toBe(true);
});

test("pin the inline reference, inspect the excerpt and filter sources", async () => {
  const app = await open("./App.tsx", { width: 1000, height: 4100 });
  await app.press("id:library");
  await app.press("id:sample-LiveAnswer >> label:NSH guide");
  expect(app.shows("text:Each view responds to the state it reads.")).toBe(true);
  await app.press("id:sample-LiveAnswer >> References · 1");
  await app.press("id:sample-SourceStack >> Sources · 2");
  await app.press("id:sample-SourceStack >> Files");
  expect(app.shows("id:sample-SourceStack >> text:NSH guide")).toBe(false);
  expect(app.shows("id:sample-SourceStack >> text:App.tsx")).toBe(true);
  await app.press("Show a code example");
  expect(app.value("Describe a task")).toBe("Show a code example");
});
