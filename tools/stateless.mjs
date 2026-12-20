import { readdirSync, readFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Every component keeps its state per mount, so a host can mount any of them in many
// surfaces, drop them and mount them again without state leaking between mounts. This check
// fails on state a module creates when it loads: a `let` or `var` binding, a Map or Set, or a
// signal, computed, linkedSignal, resource or context. Code inside functions, methods, arrow
// bodies and class instance fields runs per call or per instance and is not module state.
// WeakMap and WeakSet caches stay allowed: they derive values from keys their callers own.

const REACTIVE = ["signal", "computed", "linkedSignal", "resource", "context"];
const COLLECTIONS = new Set(["Map", "Set"]);
const OPEN = new Map([["(", ")"], ["[", "]"], ["{", "}"]]);
const CLOSE = new Set([")", "]", "}"]);
const CONTROL = new Set(["if", "for", "while", "switch", "catch", "with"]);
const STATEMENT_START = new Set(["export", "import", "const", "let", "var", "function", "class", "type", "interface", "enum", "declare", "async"]);
const REGEX_AFTER = new Set(["return", "typeof", "instanceof", "in", "of", "new", "delete", "void", "throw", "case", "do", "else", "yield", "await"]);
const JSX_AFTER = new Set(["return", "yield", "await", "default", "case", "else", "do"]);
const PUNCTUATORS = [">>>=", "...", "===", "!==", "**=", "<<=", ">>=", ">>>", "&&=", "||=", "??=", "=>", "==", "!=", "<=",
  ">=", "&&", "||", "??", "?.", "++", "--", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "**", "<<", ">>"];
const WORD = /[\p{ID_Start}$_#][\p{ID_Continue}$\u200c\u200d]*/uy;
const NUMBER = /(?:0[xXoObB][\da-fA-F_]+|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?\d[\d_]*)?)n?/y;
const JSX_NAME = /[A-Za-z_$][\w$.:-]*/y;
const GENERIC_HEAD = /<\s*[A-Za-z_$][\w$]*\s*(?:,|extends\b)/y;

const isPunct = (t, value) => t !== undefined && t.type === "punct" && t.value === value;
const isWord = (t, value) => t !== undefined && t.type === "word" && (value === undefined || t.value === value);

function lex(source, jsx) {
  const tokens = [];
  const n = source.length;
  let i = 0, line = 1, newline = true;
  const emit = (type, value) => { tokens.push({ type, value, line, newline }); newline = false; };
  const fail = message => { throw new Error(`line ${line}: ${message}`); };
  const sticky = (re) => { re.lastIndex = i; const m = re.exec(source); return m ? m[0] : ""; };

  function space() {
    while (i < n) {
      const c = source[i];
      if (c === "\n") { line++; newline = true; i++; }
      else if (/\s/.test(c)) i++;
      else if (c === "/" && source[i + 1] === "/") { while (i < n && source[i] !== "\n") i++; }
      else if (c === "/" && source[i + 1] === "*") {
        const end = source.indexOf("*/", i + 2);
        if (end < 0) fail("unterminated comment");
        for (; i < end; i++) if (source[i] === "\n") { line++; newline = true; }
        i = end + 2;
      } else return;
    }
  }
  function string(quote) {
    const start = i++;
    for (;;) {
      if (i >= n || source[i] === "\n") fail("unterminated string");
      const c = source[i++];
      if (c === "\\") { if (source[i] === "\n") line++; i++; }
      else if (c === quote) return emit("string", source.slice(start, i));
    }
  }
  function template() {
    emit("template", "`");
    i++;
    for (;;) {
      if (i >= n) fail("unterminated template");
      const c = source[i];
      if (c === "`") { i++; return; }
      if (c === "\\") { if (source[i + 1] === "\n") line++; i += 2; continue; }
      if (c === "\n") line++;
      if (c === "$" && source[i + 1] === "{") { i += 2; emit("punct", "{"); code(true); continue; }
      i++;
    }
  }
  function regex() {
    const start = i++;
    for (let inClass = false; ;) {
      if (i >= n || source[i] === "\n") fail("unterminated regular expression");
      const c = source[i++];
      if (c === "\\") i++;
      else if (c === "[") inClass = true;
      else if (c === "]") inClass = false;
      else if (c === "/" && !inClass) break;
    }
    while (i < n && /[\w$]/.test(source[i])) i++;
    emit("regex", source.slice(start, i));
  }
  function slashStartsRegex() {
    const t = tokens.at(-1);
    if (t === undefined) return true;
    if (t.type === "word") return REGEX_AFTER.has(t.value);
    return t.type === "punct" && !CLOSE.has(t.value) && t.value !== "++" && t.value !== "--";
  }
  function ltStartsJsx() {
    if (!jsx || !/[A-Za-z_$>]/.test(source[i + 1] ?? "")) return false;
    const t = tokens.at(-1);
    if (t !== undefined && !(t.type === "word" ? JSX_AFTER.has(t.value) : t.type === "punct" && !CLOSE.has(t.value))) return false;
    // `<T,>(…) =>` and `<T extends U>(…) =>` start a generic arrow function in TSX.
    return sticky(GENERIC_HEAD) === "";
  }
  function jsxString(quote) {
    const end = source.indexOf(quote, i + 1);
    if (end < 0) fail("unterminated JSX attribute");
    for (let j = i; j < end; j++) if (source[j] === "\n") line++;
    emit("string", source.slice(i, end + 1));
    i = end + 1;
  }
  function jsxElement() {
    emit("jsx", "<");
    i++;
    space();
    if (source[i] === ">") { i++; return jsxChildren(""); }
    const name = sticky(JSX_NAME);
    if (!name) fail("expected a JSX tag name");
    i += name.length;
    space();
    if (source[i] === "<") skipTypeArguments();
    for (;;) {
      space();
      const c = source[i];
      if (i >= n) fail(`unterminated JSX tag <${name}>`);
      if (c === "/" && source[i + 1] === ">") { i += 2; return emit("jsx", "/>"); }
      if (c === ">") { i++; return jsxChildren(name); }
      if (c === "{") { i++; emit("punct", "{"); code(true); continue; }
      const attribute = sticky(JSX_NAME);
      if (!attribute) fail(`unexpected ${JSON.stringify(c)} in JSX tag <${name}>`);
      i += attribute.length;
      space();
      if (source[i] !== "=") continue;
      i++;
      space();
      const v = source[i];
      if (v === '"' || v === "'") jsxString(v);
      else if (v === "{") { i++; emit("punct", "{"); code(true); }
      else if (v === "<") jsxElement();
      else fail(`unexpected JSX attribute value in <${name}>`);
    }
  }
  function skipTypeArguments() {
    for (let open = 0; i < n; i++) {
      if (source[i] === "<") open++;
      else if (source[i] === ">" && --open === 0) { i++; return; }
    }
    fail("unterminated JSX type arguments");
  }
  function jsxChildren(name) {
    for (;;) {
      if (i >= n) fail(`unterminated JSX element <${name}>`);
      const c = source[i];
      if (c === "\n") { line++; newline = true; i++; }
      else if (c === "{") { i++; emit("punct", "{"); code(true); }
      else if (c === "<" && source[i + 1] === "/") {
        const end = source.indexOf(">", i);
        if (end < 0) fail(`unterminated closing tag of <${name}>`);
        const closing = source.slice(i + 2, end).trim();
        if (closing !== name) fail(`</${closing}> closes <${name}>`);
        i = end + 1;
        return emit("jsx", "</>");
      } else if (c === "<") jsxElement();
      else i++;
    }
  }
  // Lexes code up to the end of the source, or up to and including the `}` that closes an
  // interpolation or a JSX expression when `nested` is set.
  function code(nested) {
    for (let depth = 0; ;) {
      space();
      if (i >= n) { if (nested) fail("unterminated braces"); return; }
      const c = source[i];
      if (c === '"' || c === "'") { string(c); continue; }
      if (c === "`") { template(); continue; }
      const word = sticky(WORD);
      if (word) { i += word.length; emit("word", word); continue; }
      if (/\d/.test(c) || (c === "." && /\d/.test(source[i + 1] ?? ""))) { const num = sticky(NUMBER); i += num.length; emit("number", num); continue; }
      if (c === "{") { depth++; i++; emit("punct", "{"); continue; }
      if (c === "}") {
        i++;
        emit("punct", "}");
        if (nested && depth === 0) return;
        depth--;
        continue;
      }
      if (c === "/" && slashStartsRegex()) { regex(); continue; }
      if (c === "<" && ltStartsJsx()) {
        const saved = { i, line, newline, count: tokens.length };
        try { jsxElement(); continue; } catch {
          ({ i, line, newline } = saved);
          tokens.length = saved.count;
        }
      }
      const punct = PUNCTUATORS.find(p => source.startsWith(p, i)) ?? c;
      i += punct.length;
      emit("punct", punct);
    }
  }
  code(false);
  return tokens;
}

/** Finds module-level state in one TypeScript or TSX module. Throws when the module does not lex. */
export function scanModule(source, jsx) {
  const tokens = lex(source, jsx);
  const match = new Int32Array(tokens.length).fill(-1);
  const depth = new Int32Array(tokens.length);
  const stack = [];
  tokens.forEach((t, k) => {
    depth[k] = stack.length;
    if (t.type !== "punct") return;
    if (OPEN.has(t.value)) stack.push(k);
    else if (CLOSE.has(t.value)) {
      const o = stack.pop();
      if (o === undefined || OPEN.get(tokens[o].value) !== t.value) throw new Error(`line ${t.line}: unbalanced "${t.value}"`);
      match[o] = k;
      match[k] = o;
      depth[k] = stack.length;
    }
  });
  if (stack.length) throw new Error(`line ${tokens[stack.at(-1)].line}: unclosed "${tokens[stack.at(-1)].value}"`);

  // The index of the `>` closing type arguments that open at `k`, or -1.
  function genericEnd(k) {
    if (!isPunct(tokens[k], "<") || !isWord(tokens[k - 1])) return -1;
    for (let j = k, open = 0; j < tokens.length; j++) {
      const t = tokens[j];
      if (t.type === "punct") {
        if (t.value === "<") open++;
        else if (/^>+$/.test(t.value)) { open -= t.value.length; if (open <= 0) return open === 0 ? j : -1; }
        else if (OPEN.has(t.value)) j = match[j];
        else if (![",", ".", "|", "&", "?", ":", "=>", "[", "]", "..."].includes(t.value)) return -1;
      } else if (t.type !== "word" && t.type !== "string" && t.type !== "number") return -1;
    }
    return -1;
  }

  const inFunction = new Uint8Array(tokens.length);
  const mark = (from, to) => inFunction.fill(1, from, to + 1);
  const classBodies = new Set();

  // Class bodies: instance field initializers run per instance; static ones run on load.
  tokens.forEach((t, k) => {
    const next = tokens[k + 1];
    if (!isWord(t, "class") || isPunct(tokens[k - 1], ".") || !(isWord(next) || isPunct(next, "{"))) return;
    let b = k + 1;
    for (; b < tokens.length && !(isPunct(tokens[b], "{") && depth[b] === depth[k]); b++) {
      const g = genericEnd(b);
      if (g >= 0) b = g;
      else if (isPunct(tokens[b], "(") || isPunct(tokens[b], "[")) b = match[b];
    }
    if (b >= tokens.length) return;
    classBodies.add(b);
    let isStatic = false, assign = -1;
    const finish = end => { if (assign >= 0 && !isStatic) mark(assign, end); isStatic = false; assign = -1; };
    for (let j = b + 1; j < match[b]; j++) {
      const t = tokens[j], before = tokens[j - 1];
      const continues = before.type === "punct" && !CLOSE.has(before.value) && before.value !== ";";
      if (j > b + 1 && t.newline && !continues && (t.type === "word" || t.type === "string" || isPunct(t, "[") || isPunct(t, "@") || isPunct(t, "*"))) finish(j - 1);
      if (isWord(t, "static") && assign < 0) isStatic = true;
      if (isPunct(t, "=") && assign < 0) assign = j;
      if (isPunct(t, ";")) finish(j);
      else if (OPEN.has(t.value) && t.type === "punct") j = match[j];
    }
    finish(match[b] - 1);
  });

  // The `{` that opens a function body after a parameter list closing before `k`, or -1.
  function bodyAt(k) {
    if (isPunct(tokens[k], "{")) return k;
    if (!isPunct(tokens[k], ":")) return -1;
    for (let j = k + 1; j < tokens.length; j++) {
      const t = tokens[j];
      if (t.type !== "punct") continue;
      const g = genericEnd(j);
      if (g >= 0) { j = g; continue; }
      if (t.value === "{") {
        const after = tokens[match[j] + 1];
        if (after !== undefined && after.type === "punct" && ["|", "&", "[", "{", "."].includes(after.value)) { j = match[j]; continue; }
        return j;
      }
      if (OPEN.has(t.value)) j = match[j];
      else if ([";", ",", "=", ...CLOSE].includes(t.value)) return -1;
    }
    return -1;
  }
  // Functions, methods, getters and constructors: `(params) {` or `(params): Type {`.
  tokens.forEach((t, k) => {
    if (!isPunct(t, "(")) return;
    const before = tokens[k - 1];
    if (isWord(before) && (CONTROL.has(before.value) || (before.value === "await" && isWord(tokens[k - 2], "for")))) return;
    const body = bodyAt(match[k] + 1);
    if (body >= 0 && !classBodies.has(body)) mark(k, match[body]);
  });

  function arrowStart(k) {
    for (let j = k - 1; j >= 0; j--) {
      const t = tokens[j];
      if (isPunct(t, ")")) {
        if (j === k - 1 || isPunct(tokens[j + 1], ":")) return match[j];
        j = match[j];
      } else if (j === k - 1 && isWord(t)) return j;
      else if (isPunct(t, "]") || isPunct(t, "}")) j = match[j];
      else if (t.type === "punct" && ["=", ",", ";", "(", "[", "{", "=>", "?", "&&", "||", "??"].includes(t.value)) return k;
    }
    return k;
  }
  function expressionEnd(k) {
    for (let j = k; j < tokens.length; j++) {
      const t = tokens[j];
      if (j > k && t.newline && depth[j] === 0 && isWord(t) && STATEMENT_START.has(t.value)) return j - 1;
      if (t.type !== "punct") continue;
      const g = genericEnd(j);
      if (g >= 0) j = g;
      else if (OPEN.has(t.value)) j = match[j];
      else if (CLOSE.has(t.value) || t.value === "," || t.value === ";" || t.value === "=") return j - 1;
    }
    return tokens.length - 1;
  }
  tokens.forEach((t, k) => {
    if (isPunct(t, "=>")) mark(arrowStart(k), isPunct(tokens[k + 1], "{") ? match[k + 1] : expressionEnd(k + 1));
  });

  // Local names of the reactive factories: their own names, aliases and `nsh` namespaces.
  const factories = new Map(REACTIVE.map(name => [name, name]));
  const namespaces = new Set();
  tokens.forEach((t, k) => {
    if (!isWord(t, "import") || depth[k] !== 0) return;
    let end = k + 1;
    while (end < tokens.length && !isPunct(tokens[end], ";") && !isWord(tokens[end], "import") &&
      !(isWord(tokens[end], "from") && tokens[end + 1]?.type === "string")) end++;
    if (!isWord(tokens[end], "from") || tokens[end + 1].value.slice(1, -1) !== "nsh") return;
    for (let j = k + 1; j < end; j++) {
      if (isPunct(tokens[j], "*") && isWord(tokens[j + 1], "as")) namespaces.add(tokens[j + 2].value);
      if (isWord(tokens[j]) && REACTIVE.includes(tokens[j].value) && isWord(tokens[j + 1], "as") && isWord(tokens[j + 2])) {
        factories.set(tokens[j + 2].value, tokens[j].value);
      }
    }
  });
  function factoryAt(k) {
    const t = tokens[k], before = tokens[k - 1];
    if (isPunct(before, ".") || isPunct(before, "?.")) {
      const owner = tokens[k - 2];
      return isWord(owner) && namespaces.has(owner.value) && !isPunct(tokens[k - 3], ".") && REACTIVE.includes(t.value) ? t.value : undefined;
    }
    return factories.get(t.value);
  }

  const findings = [];
  tokens.forEach((t, k) => {
    if (inFunction[k] || t.type !== "word" || (isPunct(tokens[k - 1], ".") && !namespaces.has(tokens[k - 2]?.value))) return;
    if ((t.value === "let" || t.value === "var") && depth[k] === 0 && !isWord(tokens[k - 1], "declare")) {
      findings.push({ line: t.line, kind: t.value });
    } else if (t.value === "new" && isWord(tokens[k + 1]) && COLLECTIONS.has(tokens[k + 1].value) && !isPunct(tokens[k + 2], ".")) {
      findings.push({ line: t.line, kind: tokens[k + 1].value });
    } else {
      const factory = factoryAt(k);
      if (factory === undefined) return;
      const g = genericEnd(k + 1);
      const call = g >= 0 ? g + 1 : k + 1;
      if (isPunct(tokens[call], "(") && !inFunction[call]) findings.push({ line: t.line, kind: factory });
    }
  });
  return findings;
}

function modules(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)
    .flatMap(entry => {
      const path = resolve(dir, entry.name);
      if (entry.isDirectory()) return modules(path);
      return /\.tsx?$/.test(entry.name) && !entry.name.endsWith(".d.ts") ? [path] : [];
    });
}

/** Scans every TypeScript and TSX module under `root`. */
export function scanTree(root) {
  const files = modules(root);
  const findings = files.flatMap(path => {
    const file = relative(process.cwd(), path);
    try {
      return scanModule(readFileSync(path, "utf8"), path.endsWith(".tsx")).map(f => ({ file, ...f }));
    } catch (error) {
      throw new Error(`${file}: cannot scan: ${error instanceof Error ? error.message : String(error)}`);
    }
  });
  return { files: files.length, findings };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = resolve(process.argv[2] ?? fileURLToPath(new URL("../src", import.meta.url)));
  const { files, findings } = scanTree(root);
  for (const f of findings) console.error(`${f.file}:${f.line}: module-level ${f.kind}`);
  if (findings.length) {
    console.error(`${findings.length} module-level singleton(s): keep state inside the component that owns it`);
    process.exitCode = 1;
  } else {
    console.log(`${files} modules hold no module-level state`);
  }
}
