import { computed, signal, View } from "nsh";
import { Command, Tree, type TreeItem } from "nsh/base";
import { Text, Input, fonts as devFonts } from "nsh-design/typography";
import { Icon } from "nsh-design/icons";
import { Chip, Row, type Action, type Option } from "./parts.tsx";

export interface PaletteCommand extends Action {
  keywords?: readonly string[];
  group?: string;
  shortcut?: string;
}

// Return matched character indices so filtering and highlighting agree.
function matches(text: string, query: string) {
  const letters = [...query.toLowerCase().replace(/\s/g, "")];
  const hits = new Set<number>();
  if (!letters.length) return hits;
  let pos = 0;
  for (const [i, char] of [...text].entries()) {
    if (char.toLowerCase() === letters[pos]) {
      hits.add(i);
      if (++pos === letters.length) return hits;
    }
  }
  return undefined;
}

export function CommandPalette(p: {
  placeholder: string; commands: readonly PaletteCommand[];
  ask?: { label: string; run: (query: string) => void };
  empty?: string; autoFocus?: boolean; onCancel?: () => void;
}) {
  const query = signal("");
  const results = computed(() => p.commands.filter(c =>
    [c.label, ...(c.keywords ?? [])].some(s => matches(s, query()))));
  // Prefix host ids so the optional ask row cannot mask a command.
  const entries = computed(() => {
    const list: PaletteCommand[] = results().map(c => ({...c, id: "cmd-" + c.id}));
    const message = query().trim();
    if (p.ask && message) list.push({
      id: "ask", label: p.ask.label, detail: message, icon: "sparkles", run: () => p.ask?.run(message),
    });
    return list;
  });
  return (
    <Command query={query()} onQueryChange={e => query.set(e.query)} filterable={false} autoFocus={p.autoFocus}
      items={entries().map(c => ({id: c.id, label: c.label, group: c.group, disabled: c.disabled}))}
      placeholder={p.placeholder} accessibilityLabel={p.placeholder} onCancel={p.onCancel}
      onSelect={e => {
        const item = entries().find(c => c.id === e.id);
        if (!item || item.disabled) return;
        item.run();
        query.set("");
      }}
      searchPrefix={<Icon name="search" class="text-muted-foreground" />}
      searchBarClass="h-11 flex-row items-center gap-2 rounded-lg bg-muted px-3"
      searchClass="h-11 flex-1 text-sm text-foreground" searchStyle={{fontFamily: devFonts.sans}}
      listClass="mt-1 max-h-80" groupClass="px-2 py-2 text-xs font-semibold text-muted-foreground"
      itemClass="min-h-11 justify-center rounded-lg px-3 py-1 focus:bg-primary/10 disabled:opacity-50"
      empty={<Text class="px-3 py-2 text-sm text-muted-foreground">{p.empty ?? p.placeholder}</Text>}
      renderItem={entry => {
        const option = () => entries().find(c => c.id === entry.id);
        const marked = () => matches(entry.label, query());
        return (
          <View class="flex-row items-center gap-3">
            <Icon name={option()?.icon ?? "command"} class="text-muted-foreground" />
            <View class="flex-1 gap-1">
              <Text class="text-sm text-foreground">
                <Each of={[...entry.label]}>{(letter, i) =>
                  <Text class={marked()?.has(i()) ? "font-semibold text-primary" : "text-foreground"}>{letter()}</Text>
                }</Each>
              </Text>
              <If when={option()?.detail}>{detail => <Text class="text-xs text-muted-foreground">{detail()}</Text>}</If>
            </View>
            <If when={option()?.shortcut}>{shortcut =>
              <Text class="rounded-md bg-muted px-2 py-1 font-mono text-xs text-muted-foreground">{shortcut()}</Text>
            }</If>
          </View>
        );
      }} />
  );
}

export interface ProjectFile extends Option {
  change?: "A" | "M" | "D";
  children?: readonly ProjectFile[];
}

function projectTree(files: readonly ProjectFile[], query: string, changed: boolean) {
  const index = new Map<string, { file: ProjectFile; path: string; dirty: boolean }>();
  const parents: string[] = [];
  let count = 0;
  function visit(entries: readonly ProjectFile[], prefix: string, includeAll: boolean): TreeItem[] {
    const visible: TreeItem[] = [];
    for (const file of entries) {
      const path = prefix + file.label;
      const hit = includeAll || file.label.toLowerCase().includes(query);
      const children = file.children && visit(file.children, path + "/", hit);
      const dirty = !!file.change || !!children?.some(child => index.get(child.id)?.dirty);
      index.set(file.id, { file, path, dirty });
      if ((!hit && !children?.length) || (changed && !dirty)) continue;
      if (children) parents.push(file.id);
      else if (dirty) count++;
      visible.push({id: file.id, label: file.label, children, expandable: !!children, disabled: file.disabled});
    }
    return visible;
  }
  return { items: visit(files, "", false), index, parents, count, filtered: changed || !!query };
}

export function FileExplorer(p: {
  files: readonly ProjectFile[]; selected?: string; onOpen: (id: string) => void;
  label?: string; height?: number;
  filter?: { placeholder: string; changed: string; empty: string; summary: (n: number) => string };
}) {
  const query = signal("");
  const onlyChanges = signal(false);
  const expanded = signal<string[]>([]);
  const tree = computed(() => projectTree(p.files, query().trim().toLowerCase(), onlyChanges()));
  return (
    <View class="gap-2">
      <If when={p.filter}>{f =>
        <View class="flex-row flex-wrap gap-2">
          <Input class="h-11 min-w-36 flex-1 rounded-lg bg-muted px-3 text-sm text-foreground"
            placeholder={f().placeholder} accessibilityLabel={f().placeholder} value={query()} onChange={e => query.set(e.value)} />
          <Chip label={f().changed} icon="list-filter" active={onlyChanges()} onPress={() => onlyChanges.set(!onlyChanges())} />
        </View>
      }</If>
      {/* Search expands matching ancestors. Give the manually expanded tree its own
          native rows so clearing an empty search never recycles stale row indices. */}
      <Each of={[tree()]} key={item => item.filtered ? "matches" : "all"}>{data => {
        const active = () => data().filtered ? data().parents : expanded();
        return (
          <Tree accessibilityLabel={p.label ?? p.filter?.placeholder ?? "Files"} items={data().items}
            style={{height: p.height ?? 224}} expanded={active()} selected={p.selected}
            onExpandedChange={e => { if (!data().filtered) expanded.set(e.expanded); }}
            onSelectedChange={e => {
              const next = data().index.get(e.selected)?.file;
              if (next && !next.disabled && !next.children) p.onOpen(next.id);
            }}
            listClass="flex-1" itemClass="min-h-10 justify-center rounded-lg px-2 hover:bg-muted selected:bg-primary/10 focus-visible:ring-2"
            empty={<Text class="p-3 text-sm text-muted-foreground">{p.filter?.empty}</Text>}
            renderItem={entry => {
              const meta = () => data().index.get(entry.id);
              const change = () => meta()?.file.change;
              return (
                <View style={{paddingLeft: entry.depth * 14}}>
                  <Row title={entry.label} detail={meta()?.file.detail}
                    icon={meta()?.file.icon ?? (entry.folder ? active().includes(entry.id) ? "folder-open" : "folder"
                      : /\.(tsx?|jsx?|rs|py|css|html)$/i.test(entry.label) ? "file-code" : "file-text")}>
                    <If when={meta()?.dirty && entry.folder}><View class="size-2 rounded-full bg-primary" /></If>
                    <If when={change()}>{letter =>
                      <Text class={"font-mono text-xs " + (letter() === "D" ? "text-destructive" : letter() === "A" ? "text-success" : "text-primary")}>{letter()}</Text>
                    }</If>
                  </Row>
                </View>
              );
            }} />
        );
      }}</Each>
      <If when={onlyChanges() && p.filter?.summary(tree().count)}>{summary => <Text class="text-xs text-muted-foreground">{summary()}</Text>}</If>
      <If when={p.selected && tree().index.get(p.selected)?.path}>{path =>
        <Text class="font-mono text-xs text-muted-foreground">{path()}</Text>
      }</If>
    </View>
  );
}
