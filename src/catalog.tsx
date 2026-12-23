import { Text } from "nsh-design/typography";
import { cleanup, effect, signal, View } from "nsh";
import { Button } from "nsh-design";
import type { LeafAccessibility, TsxLeafCatalogImplementation, TsxLeafComponentContext } from "nsh-gen-ui";
import definition from "./catalog.json";
import { CodeBlock } from "./content.tsx";
import type { CopyAction } from "./conversation.tsx";
import { StatCards } from "./data.tsx";
import { DetailsPanel } from "./extended/work.tsx";

/** The `catalogId` of catalog.json, for surfaces that use these components. */
export const DEV_CATALOG_ID = "aimpact-inc/nsh-dev-ui/dev/v1" as const;

/** Fixed interface copy. The host localizes it; model output never supplies it. */
export interface DevCatalogLabels {
  readonly sampleLabel: string;
}

export interface DevCatalogOptions extends DevCatalogLabels {
  /** Host-owned copy action for CodeSample. The model cannot trigger it. */
  readonly copy?: CopyAction;
}

function SampleCopyButton(p: { testID?: string; text: string; copy: CopyAction }) {
  const state = signal<"idle" | "pending" | "copied" | "failed">("idle");
  let attempt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  effect(() => {
    void p.text;
    state.set("idle");
    cleanup(() => { attempt++; clearTimeout(timer); });
  });
  async function run() {
    if (state() === "pending") return;
    const id = ++attempt;
    clearTimeout(timer);
    state.set("pending");
    try {
      await p.copy.write(p.text);
      if (id !== attempt) return;
      state.set("copied");
    } catch {
      if (id !== attempt) return;
      state.set("failed");
    }
    timer = setTimeout(() => state.set("idle"), 1600);
  }
  const label = () => state() === "copied" ? p.copy.copied : state() === "failed" ? p.copy.failed : p.copy.label;
  return (
    <Button testID={p.testID} variant="ghost" size="xs" disabled={state() === "pending"} onPress={run}>
      {label()}
    </Button>
  );
}

interface CodeSampleProps { readonly sourceCode: string; readonly codeLanguage?: string }
interface MetricCardsProps {
  readonly compare?: string;
  readonly stats: readonly {
    readonly id: string; readonly label: string; readonly detail?: string; readonly value: string;
    readonly delta?: string; readonly trend?: "up" | "down"; readonly values?: readonly number[];
  }[];
}
interface StructuredDetailsProps {
  readonly title: string; readonly kind?: string;
  readonly sections: readonly {
    readonly id: string; readonly label: string; readonly collapsed?: boolean;
    readonly rows: readonly {
      readonly id: string; readonly label: string; readonly detail?: string; readonly value?: string; readonly tags?: readonly string[];
    }[];
  }[];
}

/**
 * Only passive content belongs in model-produced surfaces. Each renderer checks its props
 * against catalog.json and the cross-field rules, because the surface does not. A failed
 * check throws, so the host's fallback replaces this block and its neighbours keep rendering.
 */
export function devCatalog(options: DevCatalogOptions): TsxLeafCatalogImplementation {
  return {
    definition,
    components: {
      CodeSample(ctx) {
        const { sourceCode, codeLanguage } = admit<CodeSampleProps>(ctx);
        return (
          <View testID={ctx.testID} {...accessibilityProps(ctx.accessibility)} class="gap-2 rounded-lg bg-ai-narrative p-3">
            <If when={options.copy} else={<Text class="text-xs font-medium text-ai-narrative-foreground">{options.sampleLabel}</Text>}>
              {copy => (
                <View class="flex-row items-center justify-between gap-2">
                  <Text class="text-xs font-medium text-ai-narrative-foreground">{options.sampleLabel}</Text>
                  <SampleCopyButton testID={ctx.testID + "-copy"} text={sourceCode} copy={copy()} />
                </View>
              )}
            </If>
            <CodeBlock testID={ctx.testID + "-code"} modelText code={sourceCode} language={codeLanguage} />
          </View>
        );
      },
      MetricCards(ctx) {
        const { compare, stats } = admit<MetricCardsProps>(ctx);
        // The schema already asks for two or more finite samples in `values`.
        unique(ctx.componentType, "/stats", stats);
        return (
          <View testID={ctx.testID} {...accessibilityProps(ctx.accessibility)}>
            <StatCards compare={compare} stats={stats.map(s => ({
              id: s.id, label: s.label, detail: s.detail, value: s.value, delta: s.delta, trend: s.trend, values: s.values,
            }))} />
          </View>
        );
      },
      StructuredDetails(ctx) {
        const { title, kind, sections } = admit<StructuredDetailsProps>(ctx);
        unique(ctx.componentType, "/sections", sections);
        sections.forEach((section, i) => unique(ctx.componentType, `/sections/${i}/rows`, section.rows));
        return (
          <View testID={ctx.testID} {...accessibilityProps(ctx.accessibility)}>
            <DetailsPanel title={title} kind={kind} sections={sections.map(section => ({
              id: section.id, label: section.label, collapsed: section.collapsed,
              rows: section.rows.map(row => ({ id: row.id, label: row.label, detail: row.detail, value: row.value, tags: row.tags })),
            }))} />
          </View>
        );
      },
    },
  };
}

function accessibilityProps({ label, description, liveRegion, hidden }: LeafAccessibility) {
  return {
    accessibilityLabel: label,
    accessibilityDescription: description,
    accessibilityLiveRegion: liveRegion === "polite" || liveRegion === "assertive" ? liveRegion : undefined,
    accessibilityElementsHidden: hidden,
  } as const;
}

type Json = null | boolean | number | string | readonly Json[] | { readonly [key: string]: Json };
type Schema = { readonly [keyword: string]: Json };

const root: Schema = definition;

/** Returns the props once they match the component's schema in catalog.json; throws otherwise. */
function admit<T>(ctx: TsxLeafComponentContext): T {
  const components = root.components as { readonly [name: string]: Schema };
  const schema = components[ctx.componentType];
  if (schema === undefined) throw new Error(`${ctx.componentType} is not in the catalog`);
  const instance = { component: ctx.componentType, ...ctx.props };
  const issue = problem(schema, instance, "");
  if (issue) throw new Error(`${ctx.componentType}: ${issue}`);
  return instance as T;
}

function unique(component: string, at: string, items: readonly { readonly id: string }[]) {
  const seen: string[] = [];
  items.forEach((item, i) => {
    if (seen.includes(item.id)) throw new Error(`${component}: ${at}/${i}/id repeats an earlier id`);
    seen.push(item.id);
  });
}

// The JSON Schema keywords catalog.json uses. Any other keyword fails closed.
const KEYWORDS = ["$ref", "type", "const", "enum", "minLength", "maxLength", "minItems", "maxItems", "items", "properties", "required", "additionalProperties"];
const TYPES = ["object", "array", "string", "number", "boolean"];

function problem(schema: Schema, value: unknown, at: string): string | undefined {
  const unsupported = Object.keys(schema).find(keyword => !KEYWORDS.includes(keyword));
  if (unsupported) throw new Error(`catalog.json uses the unsupported keyword ${unsupported}`);
  const where = at || "/";
  if (typeof schema.$ref === "string") {
    const issue = problem(resolveRef(schema.$ref), value, at);
    if (issue) return issue;
  }
  if (schema.type !== undefined) {
    if (typeof schema.type !== "string" || !TYPES.includes(schema.type)) throw new Error(`catalog.json uses the unsupported type ${String(schema.type)}`);
    if (typeOf(value) !== schema.type) return `${where} must be ${schema.type === "array" ? "a list" : schema.type === "object" ? "an object" : "a " + schema.type}`;
  }
  if (schema.const !== undefined && value !== schema.const) return `${where} must be ${JSON.stringify(schema.const)}`;
  if (Array.isArray(schema.enum) && !schema.enum.includes(value as Json)) return `${where} must be one of ${schema.enum.join(", ")}`;
  if (typeof value === "string") {
    const length = codePoints(value);
    if (typeof schema.minLength === "number" && length < schema.minLength) return `${where} needs at least ${count(schema.minLength, "character")}`;
    if (typeof schema.maxLength === "number" && length > schema.maxLength) return `${where} allows at most ${count(schema.maxLength, "character")}`;
  }
  if (Array.isArray(value)) {
    if (typeof schema.minItems === "number" && value.length < schema.minItems) return `${where} needs at least ${count(schema.minItems, "item")}`;
    if (typeof schema.maxItems === "number" && value.length > schema.maxItems) return `${where} allows at most ${count(schema.maxItems, "item")}`;
    const items = schema.items;
    if (isSchema(items)) {
      for (let i = 0; i < value.length; i++) {
        const issue = problem(items, value[i], `${at}/${i}`);
        if (issue) return issue;
      }
    }
  }
  if (typeOf(value) === "object") {
    const record = value as { readonly [key: string]: unknown };
    const properties = isSchema(schema.properties) ? schema.properties : {};
    if (Array.isArray(schema.required)) {
      const missing = schema.required.find(key => typeof key === "string" && !Object.hasOwn(record, key));
      if (typeof missing === "string") return `${at}/${pointer(missing)} is required`;
    }
    for (const [key, item] of Object.entries(record)) {
      const property = properties[key];
      if (isSchema(property)) {
        const issue = problem(property, item, `${at}/${pointer(key)}`);
        if (issue) return issue;
      } else if (schema.additionalProperties === false) {
        return `${at}/${pointer(key)} is not allowed`;
      }
    }
  }
  return undefined;
}

function resolveRef(ref: string): Schema {
  const name = ref.startsWith("#/$defs/") ? ref.slice("#/$defs/".length) : undefined;
  const defs = root.$defs;
  const target = name !== undefined && isSchema(defs) ? defs[name] : undefined;
  if (!isSchema(target)) throw new Error(`catalog.json has an unresolved $ref ${ref}`);
  return target;
}

function isSchema(value: Json | undefined): value is Schema {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function typeOf(value: unknown) {
  if (Array.isArray(value)) return "array";
  if (value === null) return "null";
  if (typeof value === "number" && !Number.isFinite(value)) return "non-finite number";
  return typeof value;
}

// JSON Schema counts string length in code points.
function codePoints(text: string) {
  let points = 0;
  for (let i = 0; i < text.length; i++, points++) {
    const unit = text.charCodeAt(i);
    if (unit >= 0xd800 && unit <= 0xdbff && i + 1 < text.length) {
      const next = text.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) i++;
    }
  }
  return points;
}

function count(n: number, noun: string) {
  return `${n} ${noun}${n === 1 ? "" : "s"}`;
}

function pointer(key: string) {
  return key.replace(/~/g, "~0").replace(/\//g, "~1");
}
