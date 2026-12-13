import { signal, View } from "nsh";
import { Button } from "nsh/base";
import { Icon } from "nsh-design/icons";
import { Text, Input } from "nsh-design/typography";
import { Chip, IconButton, Row, type Action, type Option } from "./parts.tsx";

export function SearchInput(p: {
  placeholder: string; query: string; onChange: (query: string) => void; onSearch: (query: string) => void;
  recent?: readonly string[]; answer?: string; clearLabel?: string;
  sources?: readonly Option[]; scope?: string; onScopeChange?: (id?: string) => void;
  results?: readonly Action[]; empty?: string; loading?: string;
}) {
  const source = () => p.sources?.find(item => item.id === p.scope);
  const prefix = () => p.query.match(/(?:^|\s)@([^\s]*)$/)?.[1];
  const matching = () => p.sources?.filter(s => s.label.toLowerCase().startsWith((prefix() ?? "").toLowerCase())) ?? [];
  const picking = () => !!p.onScopeChange && prefix() !== undefined;
  function pick(id: string) {
    p.onScopeChange?.(id);
    p.onChange(p.query.slice(0, p.query.lastIndexOf("@")).trim());
  }
  function submit() {
    const option = matching().find(s => !s.disabled);
    if (picking() && option) pick(option.id);
    else if (p.query.trim()) p.onSearch(p.query.trim());
  }
  return (
    <View class="gap-2">
      <View class="min-h-11 flex-row flex-wrap items-center gap-2 rounded-lg bg-muted px-2">
        <Icon name="search" class="text-muted-foreground" />
        <If when={source()}>{s => <Chip label={s().label} icon="x" active onPress={() => p.onScopeChange?.()} />}</If>
        <Input class="h-11 min-w-28 flex-1 text-sm text-foreground" value={p.query}
          placeholder={p.placeholder} accessibilityLabel={p.placeholder}
          onChange={e => p.onChange(e.value)} onSubmit={submit}
          onKeyPress={e => { if (e.key === "Backspace" && !p.query) p.onScopeChange?.(); }} />
        <If when={p.query && p.clearLabel}>
          <IconButton label={p.clearLabel!} compact icon="x" onPress={() => p.onChange("")} />
        </If>
      </View>
      <If when={picking()} else={
        <View class="gap-2">
          <If when={!p.query.trim()} else={
            <View class="gap-2">
              <If when={p.loading || p.answer}>{answer =>
                <View class="border-b border-border pb-2" accessibilityLiveRegion="polite">
                  <Row title={answer()} icon={p.loading ? "loader-circle" : "sparkles"} iconClass="text-primary" />
                </View>
              }</If>
              <If when={p.results && !p.loading && !p.results.length && p.empty}>
                <Text class="text-sm text-muted-foreground">{p.empty}</Text>
              </If>
              <Each of={p.results ?? []} key={item => item.id}>
                {item => {
                  const at = () => item().label.toLowerCase().indexOf(p.query.trim().toLowerCase());
                  return (
                    <Button accessibilityLabel={item().label} disabled={item().disabled} onPress={() => item().run()}
                      class="min-h-11 flex-row items-center gap-3 rounded-lg px-2 hover:bg-muted focus-visible:ring-2">
                      <Icon name={item().icon ?? "file-text"} class="text-muted-foreground" />
                      <View class="flex-1 gap-1">
                        <If when={at() >= 0} else={<Text class="text-sm text-foreground">{item().label}</Text>}>
                          <Text class="text-sm text-foreground">
                            {item().label.slice(0, at())}
                            <Text class="font-semibold text-primary">{item().label.slice(at(), at() + p.query.trim().length)}</Text>
                            {item().label.slice(at() + p.query.trim().length)}
                          </Text>
                        </If>
                        <If when={item().detail}>{detail => <Text class="text-xs text-muted-foreground">{detail()}</Text>}</If>
                      </View>
                      <Icon name="arrow-up-right" class="text-muted-foreground" />
                    </Button>
                  );
                }}
              </Each>
            </View>
          }>
            <Each of={p.recent ?? []} key={q => q}>
              {q => <Chip icon="history" quiet label={q()} onPress={() => { p.onChange(q()); p.onSearch(q()); }} />}
            </Each>
          </If>
        </View>
      }>
        <Each of={matching()} key={s => s.id}>
          {s => <Chip icon={s().icon ?? "at-sign"} label={"@" + s().label} disabled={s().disabled} onPress={() => pick(s().id)} />}
        </Each>
      </If>
    </View>
  );
}

export interface FormField extends Option {
  value: string;
  multiline?: boolean;
  maxLength?: number;
  choices?: readonly Option[];
  validate?: (value: string) => string | undefined;
}

export function Form(p: {
  fields: readonly FormField[]; onChange: (id: string, value: string) => void;
  onSubmit: () => void | Promise<void>; submitLabel: string; errorLabel?: string;
  draft?: { id: string; label: string; busyLabel?: string; disabled?: boolean; run: () => void | Promise<void> };
}) {
  const attempted = signal(false);
  const busy = signal<"draft" | "submit" | null>(null);
  const failed = signal(false);
  const drafted = signal<string[]>([]);
  function edit(id: string, value: string) {
    drafted.set(drafted().filter(key => key !== id));
    failed.set(false);
    p.onChange(id, value);
  }
  async function run(mode: "draft" | "submit") {
    if (busy()) return;
    if (mode === "submit") {
      attempted.set(true);
      if (p.fields.some(f => !f.disabled && f.validate?.(f.value))) return;
    }
    busy.set(mode);
    failed.set(false);
    try {
      if (mode === "draft") {
        const before = new Map(p.fields.map(field => [field.id, field.value]));
        await p.draft?.run();
        drafted.set(p.fields.filter(f => before.get(f.id) !== f.value).map(f => f.id));
      } else {
        await p.onSubmit();
        attempted.set(false);
      }
    } catch {
      failed.set(true);
    } finally {
      busy.set(null);
    }
  }
  return (
    <View class="gap-3">
      <Each of={p.fields} key={f => f.id}>
        {f => {
          const disabled = () => !!f().disabled || !!busy();
          return (
            <View class="gap-1.5">
              <View class="flex-row items-center gap-2">
                <Text class="text-sm font-medium text-foreground">{f().label}</Text>
                <If when={drafted().includes(f().id)}><Icon name="sparkles" class="text-primary" /></If>
                <If when={f().maxLength}>
                  <Text class="ml-auto text-xs tabular-nums text-muted-foreground">{f().value.length} / {f().maxLength}</Text>
                </If>
              </View>
              <If when={f().choices} else={
                <Input class={"rounded-lg border border-border px-3 text-sm text-foreground disabled:opacity-50 " + (f().multiline ? "h-24 py-3" : "h-11")}
                  multiline={f().multiline} maxLength={f().maxLength} value={f().value}
                  accessibilityLabel={f().label} placeholder={f().detail} disabled={disabled()} onChange={e => edit(f().id, e.value)} />
              }>
                <View class="flex-row flex-wrap gap-2">
                  <Each of={f().choices ?? []} key={choice => choice.id}>
                    {choice => <Chip label={choice().label} icon={choice().icon} detail={choice().detail}
                      active={choice().id === f().value} disabled={disabled() || choice().disabled} onPress={() => edit(f().id, choice().id)} />}
                  </Each>
                </View>
              </If>
              <If when={attempted() && !f().disabled && f().validate?.(f().value)}>
                {message => <Text role="alert" class="text-xs text-destructive">{message()}</Text>}
              </If>
            </View>
          );
        }}
      </Each>
      <If when={failed()}><Text role="alert" class="text-sm text-destructive">{p.errorLabel ?? "Could not save. Please try again."}</Text></If>
      <View class="flex-row flex-wrap gap-2">
        <If when={p.draft}>{draft => <Chip icon="sparkles" label={busy() === "draft" ? draft().busyLabel ?? draft().label : draft().label}
          disabled={!!busy() || draft().disabled} onPress={() => run("draft")} />}</If>
        <Chip label={p.submitLabel} disabled={!!busy()} onPress={() => run("submit")} active />
      </View>
    </View>
  );
}
