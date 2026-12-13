import { quote } from "dev-ui/extended";
import { expect, open, test } from "nsh/test";

async function samples() {
  const app = await open("./App.tsx", {width: 1200, height: 4800});
  await app.press("id:library");
  await app.press("id:group-Account");
  return app;
}

test("validate addresses, retry dummy digits and return from the connected view", async () => {
  const app = await samples();
  await app.press("Show code entry");
  expect(app.shows("text:Check your address")).toBe(true);
  await app.type("Example email", "ada@example.org");
  await app.press("Show code entry");
  await app.type("label:Sample code 123456", "654321");
  await app.press("Verify example");
  expect(app.shows("text:Try the sample digits")).toBe(true);
  await app.type("label:Sample code 123456", "123456");
  await app.press("Verify example");
  expect(app.shows("text:Demo complete")).toBe(true);
  await app.press("Continue with Workspace");
  expect(app.shows("text:Demo account")).toBe(true);
  await app.press("Disconnect");
  expect(app.shows("text:Last used")).toBe(true);
});

test("show consistent yearly estimates in pricing and at checkout, then simulate locally", async () => {
  const app = await samples();
  await app.press("id:sample-PricingCards >> Yearly");
  await app.press("Choose Team");
  expect(app.shows("id:sample-PricingCards >> text:$192.00")).toBe(true);
  expect(app.shows("id:sample-PaymentForm >> text:$192.00")).toBe(true);
  expect(app.shows("id:sample-PaymentForm >> text:$48.00")).toBe(true);
  await app.press("Use sample payment method");
  await app.press("Simulate payment");
  expect(app.shows("text:Simulation complete")).toBe(true);
});

test("use integer minor units, enforce minimum seats and reject invalid discounts or overflow", () => {
  const offer = {id: "team", label: "Team", features: [], price: 999, minimum: 2};
  expect(quote(offer, "year", 2, 15)?.total).toBe(20380);
  expect(quote(offer, "month", 2, 15)?.total).toBe(1998);
  expect(quote(offer, "month", 1)).toBe(null);
  expect(quote(offer, "year", 2, 110)).toBe(null);
  expect(quote(offer, "year", Number.MAX_SAFE_INTEGER)).toBe(null);
});
