import { createAnimatedValue, signal, View } from "nsh";
import { Button } from "nsh/base";
import { Icon } from "nsh-design/icons";
import { Input, Text } from "nsh-design/typography";
import { Chip, Row, type Option } from "../parts.tsx";
import { Badge } from "./controls.tsx";

export interface KanbanColumn extends Option { limit?: number }
export interface KanbanCard extends Option {
  column: string; owner?: string; priority?: string; tags?: readonly string[];
  subtasks?: readonly { label: string; done: boolean }[];
}
function full(cards: readonly KanbanCard[], column: KanbanColumn) {
  return column.limit !== undefined && cards.filter(c => c.column === column.id).length >= column.limit;
}

/** Column-relative index after removing the moving card. Reject invalid drops without mutating the input. */
export function moveCard(cards: readonly KanbanCard[], columns: readonly KanbanColumn[], id: string, target: string, index: number) {
  const card = cards.find(c => c.id === id);
  const column = columns.find(c => c.id === target);
  if (!card || !column || column.disabled || card.disabled || !Number.isFinite(index) ||
      (card.column !== target && full(cards, column))) return cards;
  const next = cards.filter(c => c.id !== id);
  const siblings = next.filter(c => c.column === target);
  const before = siblings[Math.max(0, Math.floor(index))];
  const last = siblings[siblings.length - 1];
  const at = before ? next.indexOf(before) : last ? next.indexOf(last) + 1 : next.length;
  next.splice(at, 0, {...card, column: target});
  return next;
}

export function KanbanBoard(p: {
  columns: readonly KanbanColumn[]; cards: readonly KanbanCard[]; onChange: (cards: readonly KanbanCard[]) => void;
  onAdd?: (column: string, title: string) => void; onOpen?: (id: string) => void;
  labels: { search: string; board: string; list: string; add: string; title: string; save: string; close: string;
    move: string; up: string; down: string; full: string };
}) {
  const width = signal(0);
  const query = signal("");
  const list = signal(false);
  const selected = signal("");
  const creating = signal("");
  const draft = signal("");
  const pitch = 112;
  const vertical = () => list() || width() < 180 * p.columns.length;
  const columnPitch = () => (width() + 12) / Math.max(1, p.columns.length);
  const current = () => p.cards.find(c => c.id === selected());
  const rows = (column: string) => p.cards.filter(c => c.column === column);
  const matches = (item: KanbanCard) => [item.label, item.owner, item.priority, ...(item.tags ?? [])]
    .join(" ").toLowerCase().includes(query().trim().toLowerCase());
  function edit(card?: KanbanCard, column = "") {
    selected.set(card?.id ?? ""); creating.set(column); draft.set(card?.label ?? "");
    if (card) p.onOpen?.(card.id);
  }
  function patch(changes: Partial<KanbanCard>) {
    p.onChange(p.cards.map(c => c.id === selected() ? {...c, ...changes} : c));
  }
  function move(card: KanbanCard, column: string, index: number) {
    const next = moveCard(p.cards, p.columns, card.id, column, index);
    if (next !== p.cards) p.onChange(next);
  }
  function save() {
    const target = p.columns.find(c => c.id === creating());
    if (!draft().trim()) return;
    if (target && !target.disabled && !full(p.cards, target)) p.onAdd?.(target.id, draft().trim());
    else if (current() && !current()?.disabled) patch({label: draft().trim()});
    else return;
    edit();
  }
  function Card(c: { item: KanbanCard; column: number; index: number }) {
    const drag = {x: createAnimatedValue(0), y: createAnimatedValue(0)};
    const draggable = () => !c.item.disabled && !vertical() && !query().trim();
    const count = () => c.item.subtasks?.filter(t => t.done).length;
    return (
      <View testID={"kanban-" + c.item.id} role="button" accessible accessibilityLabel={c.item.label}
        accessibilityState={{selected: selected() === c.item.id, disabled: !!c.item.disabled}}
        class={"justify-between rounded-lg border bg-card p-3 shadow-sm focus-visible:ring-2 " +
          (selected() === c.item.id ? "border-primary" : "border-border")}
        style={{height: pitch - 8, transform: [{translateX: drag.x}, {translateY: drag.y}]}}
        onPress={() => { if (!c.item.disabled) edit(c.item); }}
        pan={draggable() ? drag : undefined} onPanEnd={e => {
          drag.x.set(0); drag.y.set(0);
          if (e.cancelled || !draggable()) return;
          const target = p.columns[c.column + Math.round(e.translation.x / columnPitch())];
          if (target) move(c.item, target.id, c.index + Math.round(e.translation.y / pitch));
        }}>
        <View class="gap-1">
          <Text class="text-sm font-semibold leading-5 text-foreground line-clamp-2">{c.item.label}</Text>
          <Text class="text-xs text-muted-foreground line-clamp-1">{[c.item.priority, ...(c.item.tags ?? [])].filter(Boolean).join(" · ")}</Text>
        </View>
        <View class="flex-row items-center gap-2">
          <Icon name="user-round" size={14} class="text-muted-foreground" />
          <Text class="flex-1 text-xs text-muted-foreground line-clamp-1">{c.item.owner}</Text>
          <If when={c.item.subtasks?.length}><Text class="text-xs tabular-nums text-muted-foreground">{count()}/{c.item.subtasks?.length}</Text></If>
        </View>
      </View>
    );
  }
  return (
    <View class="gap-3" onLayout={e => width.set(e.bounds.size.width)}>
      <View class="flex-row flex-wrap items-center gap-2">
        <Input placeholder={p.labels.search} accessibilityLabel={p.labels.search} value={query()} onChange={e => query.set(e.value)}
          class="h-11 min-w-36 flex-1 rounded-lg bg-muted px-3 text-sm text-foreground" />
        <If when={width() >= 180 * p.columns.length}>
          <Chip label={list() ? p.labels.board : p.labels.list} icon={list() ? "layout-grid" : "list"} onPress={() => list.set(!list())} />
        </If>
      </View>
      <View class={vertical() ? "gap-3" : "flex-row gap-3"}>
        <Each of={p.columns} key={col => col.id}>{(col, colIndex) =>
          <View class={(vertical() ? "" : "flex-1 ") + "gap-2 rounded-xl bg-muted p-2"} testID={"lane-" + col().id}>
            <View class="h-9 flex-row items-center gap-2 px-1">
              <Text class="flex-1 text-sm font-semibold text-foreground line-clamp-1">{col().label}</Text>
              <Badge tone={full(p.cards, col()) ? "warning" : "neutral"}
                label={rows(col().id).length + (col().limit === undefined ? "" : "/" + col().limit)} />
            </View>
            <Each of={rows(col().id).filter(matches)} key={c => c.id}>
              {(card, index) => <Card item={card()} index={index()} column={colIndex()} />}
            </Each>
            <If when={p.onAdd}>
              <Chip quiet disabled={col().disabled || full(p.cards, col())}
                label={full(p.cards, col()) ? p.labels.full : p.labels.add} icon="plus" onPress={() => edit(undefined, col().id)} />
            </If>
          </View>}
        </Each>
      </View>
      <If when={current() || creating()}>
        <View class="gap-2 border-t border-border pt-3">
          <View class="flex-row flex-wrap items-center gap-2">
            <Input accessibilityLabel={p.labels.title} placeholder={p.labels.title} value={draft()}
              onChange={e => draft.set(e.value)} onSubmit={save} class="h-11 min-w-40 flex-1 rounded-lg bg-muted px-3 text-sm text-foreground" />
            <Chip label={p.labels.save} active disabled={!draft().trim()} onPress={save} />
            <Chip label={p.labels.close} quiet onPress={() => edit()} />
          </View>
          <If when={current()}>{card => {
            const index = () => rows(card().column).findIndex(c => c.id === card().id);
            return (
              <View class="gap-2">
                <If when={card().detail}><Text class="text-sm text-muted-foreground">{card().detail}</Text></If>
                <Row title={p.labels.move} />
                <View class="flex-row flex-wrap gap-2">
                  <Each of={p.columns} key={c => c.id}>{col =>
                    <Chip label={col().label} active={card().column === col().id}
                      disabled={col().disabled || card().column === col().id || full(p.cards, col())}
                      onPress={() => move(card(), col().id, rows(col().id).length)} />}</Each>
                  <Chip quiet icon="arrow-up" label={p.labels.up} disabled={index() <= 0}
                    onPress={() => move(card(), card().column, index() - 1)} />
                  <Chip quiet icon="arrow-down" label={p.labels.down} disabled={index() >= rows(card().column).length - 1}
                    onPress={() => move(card(), card().column, index() + 1)} />
                </View>
                <Each of={card().subtasks ?? []}>{(s, i) => <Chip label={s().label} icon={s().done ? "square-check" : "square"}
                  quiet onPress={() => patch({subtasks: card().subtasks?.map((t, j) => j === i() ? {...t, done: !t.done} : t)})} />}</Each>
              </View>
            );
          }}</If>
        </View>
      </If>
    </View>
  );
}
