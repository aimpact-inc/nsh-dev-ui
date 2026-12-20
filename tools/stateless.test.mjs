import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { scanModule, scanTree } from "./stateless.mjs";

const script = fileURLToPath(new URL("./stateless.mjs", import.meta.url));
const src = fileURLToPath(new URL("../src", import.meta.url));
const kinds = (source, jsx = true) => scanModule(source, jsx).map(f => `${f.line}:${f.kind}`);

test("src holds no module-level state", () => {
  const { files, findings } = scanTree(src);
  assert.ok(files > 50);
  assert.deepEqual(findings, []);
});

test("every kind of module-level state is a finding", () => {
  assert.deepEqual(kinds([
    'import { signal as makeSignal } from "nsh";',
    'import * as N from "nsh";',
    "let count = 0;",
    "export var total = 1;",
    "const a = signal(0);",
    "const b = makeSignal<number>(1);",
    "export const c = computed(() => 1);",
    "const d = { nested: [linkedSignal(() => 1)] };",
    "const e = resource(async () => 1);",
    "const f = N.context(undefined);",
    "const g = new Map<string, number>();",
    "const h = Object.freeze(new Set([1]));",
    "class Store { static cache = new Map(); field = new Set(); }",
  ].join("\n")), [
    "3:let", "4:var", "5:signal", "6:signal", "7:computed", "8:linkedSignal", "9:resource", "10:context",
    "11:Map", "12:Set", "13:Map",
  ]);
});

test("state created per call, per mount or per instance is not a finding", () => {
  assert.deepEqual(kinds([
    'import { signal } from "nsh";',
    "const cache = new WeakMap<object, string>();",
    "const make = (seed = signal(0)) => signal(seed());",
    "const table = <K, V>() => new Map<K, Map<K, V>>();",
    "export function Counter(p: { label: string }): JSX.Element {",
    "  let clicks = 0;",
    "  const count = signal(0);",
    '  return <View class="row" label="it\'s">Don\'t {count()} {"signal(1)"} <Text>{clicks}</Text></View>;',
    "}",
    "const methods = { make() { return new Set(); }, get map(): Map<string, number> { return new Map(); } };",
    "class Holder {",
    "  cache = new Map();",
    "  handler = () => signal(1)",
    "  read(): Set<number> { return new Set(); }",
    "}",
    "// let comment = signal(0);",
    'const text = "new Map() and let";',
    "const pattern = /signal\\(/g;",
    "type Index = Map<string, Set<number>>;",
    "const view = <If when={true}>{value => <Text>{value()}</Text>}</If>;",
  ].join("\n")), []);
});

test("plain TypeScript modules lex generics as operators", () => {
  assert.deepEqual(kinds("const pick = <T>(xs: T[]) => xs[0];\nexport let last = pick([1]);", false), ["2:let"]);
});

test("a module that does not lex fails the scan instead of passing it", () => {
  assert.throws(() => scanModule("export function broken() {\n  return [1, 2;\n}", false), /unbalanced/);
  assert.throws(() => scanModule('const text = "open', false), /unterminated string/);
});

test("the command fails on a seeded violation and passes a clean tree", () => {
  const dir = mkdtempSync(join(tmpdir(), "dev-ui-stateless-"));
  try {
    mkdirSync(join(dir, "nested"));
    writeFileSync(join(dir, "clean.tsx"), 'import { signal } from "nsh";\nexport function A() { const on = signal(false); return <View />; }\n');
    const clean = spawnSync(process.execPath, [script, dir], { encoding: "utf8" });
    assert.equal(clean.status, 0, clean.stderr);
    assert.match(clean.stdout, /1 modules hold no module-level state/);

    writeFileSync(join(dir, "nested", "seeded.ts"), 'import { signal } from "nsh";\n\nexport const shared = signal(0);\n');
    const seeded = spawnSync(process.execPath, [script, dir], { encoding: "utf8" });
    assert.equal(seeded.status, 1);
    assert.match(seeded.stderr, /seeded\.ts:3: module-level signal/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
