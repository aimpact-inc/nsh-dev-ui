import { expect, open, test } from "nsh/test";

async function samples() {
  const app = await open("./App.tsx", {width: 1200, height: 4800});
  await app.press("id:library");
  await app.press("id:group-Agent");
  return app;
}

test("expand tool output, add a direction and save preferences", async () => {
  const app = await samples();
  await app.press("id:call-check");
  expect(app.shows("text:Typecheck passed")).toBe(true);
  await app.type("Add direction", "Check dark mode");
  await app.press("Send direction");
  expect(app.shows("text:Check dark mode")).toBe(true);
  await app.press("Plan only");
  await app.press("$10");
  await app.press("Save preferences");
  expect(app.shows("text:Saved plan · $10")).toBe(true);
});

test("drill into a failed case, assign a reviewer and toggle manual control", async () => {
  const app = await samples();
  await app.press("label:Failed");
  await app.press("Title length");
  expect(app.shows("text:80 characters")).toBe(true);
  await app.press("Shorten title");
  expect(app.shows("text:No cases in this filter")).toBe(true);
  await app.press("id:sample-HumanHandoff >> Ada");
  await app.press("Lin");
  await app.press("Simulate handoff");
  expect(app.shows("text:Waiting for Lin")).toBe(true);
  await app.press("Take control");
  expect(app.shows("text:Manual control")).toBe(true);
  await app.press("Return control");
  await app.press("Pause session");
  expect(app.shows("text:Session paused")).toBe(true);
});

test("run a voice simulation and switch the displayed artifact", async () => {
  const app = await samples();
  await app.press("Start preview");
  await app.press("Mute");
  expect(app.shows("text:Muted")).toBe(true);
  await app.press("End preview");
  expect(app.shows("text:Session ended")).toBe(true);
  await app.press("Previous version");
  expect(app.shows("text:Initial draft")).toBe(true);
});

test("separate drafts by conversation and attach the response to the right chat", async () => {
  const app = await samples();
  await app.press("Read two files");
  expect(app.texts().join(" ")).toContain("board.tsx");
  await app.press("Close context");
  expect(app.shows("text:Review context")).toBe(false);
  await app.type("New message", "Review the labels");
  await app.press("Code chat");
  await app.type("New message", "Inspect changes");
  await app.press("Send message");
  await app.press("Stop response");
  expect(app.shows("text:Response stopped")).toBe(true);
  await app.press("Board chat");
  expect(app.shows("text:Response stopped")).toBe(false);
  await app.press("Send message");
  expect(app.shows("text:Review the labels")).toBe(true);
  expect(app.shows("text:Inspect changes")).toBe(false);
});
