import { signal, View, windowSize, type JSX } from "nsh";
import { Button } from "nsh/base";
import { Text } from "nsh-design/typography";
import { Icon } from "nsh-design/icons";
import { Actions, Chip, Meter, Row, type Action, type Option } from "./parts.tsx";

export interface DecisionQuestion {
  id: string;
  label: string;
  choices: readonly Option[];
  skipLabel?: string;
}

export function DecisionPrompt(p: {
  questions: readonly DecisionQuestion[];
  submit: string;
  backLabel?: string;
  doneLabel?: string;
  onSubmit: (answers: Readonly<Record<string, string | null>>) => void;
}) {
  const page = signal(0);
  const answers = signal<Record<string, string | null>>({});
  const current = () => p.questions[page()];
  function choose(q: DecisionQuestion, id: string | null) {
    if (id === null ? !q.skipLabel : !q.choices.some(c => c.id === id && !c.disabled)) return;
    answers.set({ ...answers(), [q.id]: id });
  }
  function advance(skip = false) {
    const question = current();
    if (!question) return;
    if (skip) choose(question, null);
    const valid = p.questions.slice(0, page() + 1).every(q => {
      const answer = answers()[q.id];
      return answer === null ? !!q.skipLabel : q.choices.some(c => !c.disabled && c.id === answer);
    });
    if (!valid) return;
    page.set(page() + 1);
    if (!current()) p.onSubmit(Object.fromEntries(p.questions.map(q => [q.id, answers()[q.id]!])));
  }
  return (
    <View class="gap-3">
      <If when={p.questions.length > 1}>
        <Meter label={current()?.label ?? p.doneLabel ?? p.submit} value={page() * 100 / p.questions.length} />
      </If>
      <If when={current()} else={
        <View class="gap-2">
          <Each of={p.questions} key={q => q.id}>
            {q => <Row title={q().label} icon="check" iconClass="text-success"
              detail={q().choices.find(c => answers()[q().id] === c.id)?.label ?? q().skipLabel} />}
          </Each>
          <If when={p.doneLabel}>{done => <Text class="text-sm text-primary">{done()}</Text>}</If>
        </View>
      }>{question =>
        <View class="gap-3">
          <View class="flex-row items-center gap-3">
            <Text role="header" class="flex-1 text-sm font-semibold text-foreground">{question().label}</Text>
            <Text class="text-xs tabular-nums text-muted-foreground">{page() + 1} / {p.questions.length}</Text>
          </View>
          <Each of={question().choices} key={c => c.id}>
            {(c, index) => {
              const selected = () => answers()[question().id] === c().id;
              return (
                <Button disabled={c().disabled} selected={selected()} accessibilityLabel={c().label}
                  class="min-h-11 flex-row items-center gap-3 rounded-lg border border-border px-3 py-2 hover:bg-muted selected:bg-primary/5 selected:border-primary disabled:opacity-50"
                  onPress={() => choose(question(), c().id)}>
                  <Text class="rounded-md bg-muted px-2 py-1 font-mono text-xs text-muted-foreground">{index() + 1}</Text>
                  <View class="flex-1"><Row title={c().label} detail={c().detail} /></View>
                  <If when={selected()}><Icon name="check" class="text-primary" /></If>
                </Button>
              );
            }}
          </Each>
          <View class="flex-row flex-wrap items-center gap-2">
            <If when={page() > 0 && p.backLabel}>
              <Chip quiet label={p.backLabel ?? ""} icon="arrow-left" onPress={() => page.set(page() - 1)} />
            </If>
            <View class="flex-1" />
            <If when={question().skipLabel}>{label =>
              <Chip quiet label={label()} onPress={() => advance(true)} />
            }</If>
            <Chip active label={p.submit} icon="corner-down-left" disabled={!question().choices.some(
              c => !c.disabled && c.id === answers()[question().id])} onPress={() => advance()} />
          </View>
        </View>
      }</If>
    </View>
  );
}

export function ActionCards(p: {
  cards: readonly (Option & { preview?: JSX.Element; action: Action })[];
}) {
  return (
    <View class={windowSize().width >= 900 ? "flex-row flex-wrap gap-3" : "gap-3"}>
      <Each of={p.cards} key={c => c.id}>
        {c => <View class="min-w-44 flex-1 justify-between gap-3 rounded-xl border border-border p-4">
          {c().preview}
          <Row title={c().label} detail={c().detail} icon={c().icon} />
          <Actions actions={[c().action]} />
        </View>}
      </Each>
    </View>
  );
}

export type EditDecision = "accept" | "reject";
export interface Edit {
  id: string;
  before: string;
  after: string;
  note?: string;
  decision?: EditDecision;
}

export function InlineTextDiff(p: {
  edits: readonly (Edit | string)[]; acceptLabel: string; rejectLabel: string;
  onDecision: (id: string, choice: EditDecision) => void;
  bulk?: { accept: string; reject: string; done: string };
}) {
  const changes = () => p.edits.filter((part): part is Edit => typeof part !== "string");
  const pending = () => changes().filter(e => !e.decision);
  function decideAll(decision: EditDecision) {
    for (const edit of pending()) p.onDecision(edit.id, decision);
  }
  return (
    <View class="gap-3">
      <Each of={p.edits}>
        {part => {
          const edit = () => { const e = part(); return typeof e === "string" ? undefined : e; };
          const prose = () => { const e = part(); return typeof e === "string" ? e : ""; };
          return (
            <If when={edit()} else={<Text class="text-sm leading-6 text-foreground">{prose()}</Text>}>
              {e => <View class="gap-2">
                <If when={e().decision !== "accept" && e().before}>
                  <Text class={e().decision ? "text-sm text-foreground" : "text-sm text-destructive line-through"}>{e().before}</Text>
                </If>
                <If when={e().decision !== "reject" && e().after}>
                  <Text class={e().decision ? "text-sm text-foreground" : "text-sm font-medium text-success"}>{e().after}</Text>
                </If>
                <If when={!e().decision}>
                  <If when={e().note}>{note =>
                    <Row icon="triangle-alert" iconClass="text-warning" title={note()} />
                  }</If>
                  <View class="flex-row flex-wrap gap-2">
                    <Chip icon="x" label={p.rejectLabel} onPress={() => p.onDecision(e().id, "reject")} />
                    <Chip icon="check" label={p.acceptLabel} onPress={() => p.onDecision(e().id, "accept")} />
                  </View>
                </If>
              </View>}
            </If>
          );
        }}
      </Each>
      <If when={p.bulk}>{labels =>
        <View class="flex-row flex-wrap items-center gap-2 border-t border-border pt-3">
          <Text class="text-xs tabular-nums text-muted-foreground">{changes().length - pending().length} / {changes().length}</Text>
          <View class="flex-1" />
          <If when={pending().length} else={<Text class="text-sm text-success">{labels().done}</Text>}>
            <Chip label={labels().reject} onPress={() => decideAll("reject")} />
            <Chip label={labels().accept} active onPress={() => decideAll("accept")} />
          </If>
        </View>
      }</If>
    </View>
  );
}
