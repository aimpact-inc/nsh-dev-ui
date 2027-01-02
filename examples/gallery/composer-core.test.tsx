import { expect, test } from "nsh/test";
import { ComposerCore } from "dev-ui/native";

test("the TSX native bridge keeps the existing controlled Composer policy", () => {
  expect(ComposerCore.canSend(false, true, false, false, false)).toBe(false);
  expect(ComposerCore.canSend(true, true, false, false, false)).toBe(true);
  expect(ComposerCore.canSend(true, false, false, false, false)).toBe(false);
  expect(ComposerCore.canSend(true, true, true, false, false)).toBe(false);
  expect(ComposerCore.canSend(true, true, false, true, false)).toBe(false);
  expect(ComposerCore.canSend(true, true, false, false, true)).toBe(false);
  expect(ComposerCore.canStop(true, false, false)).toBe(true);
  expect(ComposerCore.canStop(true, true, false)).toBe(true);
  expect(ComposerCore.canStop(true, false, true)).toBe(false);
  expect(ComposerCore.canStop(false, false, false)).toBe(false);
});

test("attachment readiness uses the same native rule as Rust consumers", () => {
  expect(ComposerCore.attachmentReady(100, false, false)).toBe(true);
  expect(ComposerCore.attachmentReady(99.9, false, false)).toBe(false);
  expect(ComposerCore.attachmentReady(100, true, false)).toBe(false);
  expect(ComposerCore.attachmentReady(100, false, true)).toBe(false);
  expect(ComposerCore.attachmentReady(NaN, false, false)).toBe(false);
  expect(ComposerCore.attachmentReady(Infinity, false, false)).toBe(false);
});
