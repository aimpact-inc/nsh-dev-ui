import { signal, View } from "nsh";
import { DevText as Text } from "dev-ui";
import * as E from "dev-ui/extended";
import { Sample } from "../Sample.tsx";
import { lang, t } from "../language.ts";

export function PickersSamples() {
  const country = signal("JP");
  const exchange = signal<E.Exchange>({from: "USD", to: "TWD", amount: 25});
  const filters = signal<E.FilterRule[]>([]);
  const refs = signal<E.DataRef[]>([]);
  const context = signal<Record<string,string>>({team: "design", channel: "draft"});
  const dates = signal<[string | null, string | null] | null>(null);
  const report = signal("");
  const schedule = signal(t("Today"));
  const results = [{id: "a", label: t("Polish icons"), stage: "open"}, {id: "b", label: t("Align labels"), stage: "done"}];
  const status = signal("");
  return (
    <View class="gap-4">
      <Sample title="CountrySelect">
        <E.CountrySelect label={t("Region")} placeholder={t("Find a region")} empty={t("No region found")} value={country()} onChange={country.set}
          countries={[{code: "JP", name: t("Japan"), currency: "JPY"}, {code: "NZ", name: t("New Zealand"), currency: "NZD"},
            {code: "CA", name: t("Canada"), currency: "CAD"}, {code: "KR", name: t("South Korea"), currency: "KRW"}]} />
      </Sample>
      <Sample title="CurrencyConverter">
        <E.CurrencyConverter labels={{from: t("Pay"), to: t("Receive"), swap: t("Swap"), unavailable: t("No rate")}}
          currencies={[{code: "USD", rate: 1}, {code: "TWD", rate: 32}, {code: "JPY", rate: 150, decimals: 0}]}
          updated={t("Illustrative rates")} value={exchange()} onChange={exchange.set} />
      </Sample>
      <Sample title="FilterMenu">
        <E.FilterMenu fields={[{id: "stage", label: t("Stage"), icon: "activity", options: [
          {id: "open", label: t("Open")}, {id: "done", label: t("Completed")},
        ]}]} value={filters()} onChange={filters.set}
          labels={{add: t("Add filter"), is: t("is"), isNot: t("is not"), clear: t("Clear filters"), remove: t("Remove"), empty: t("No tasks")}}
          results={results.filter(r => filters().every(f => f.negate ? r.stage !== f.value : r.stage === f.value))
            .map(r => ({...r, run: () => status.set((lang === "zh" ? "已选择 " : "Selected ") + r.label)}))} />
        <If when={status()}><Text class="text-sm text-muted-foreground">{status()}</Text></If>
      </Sample>
      <Sample title="DataPicker">
        <E.DataPicker fields={[{id: "summary", label: t("Message"), refs: refs()}]}
          sources={[{id: "pr", label: t("Pull request"), icon: "git-pull-request", fields: [
            {name: "title", type: "text", sample: t("Adjust spacing")}, {name: "number", type: "number", sample: "128"},
          ]}]} onChange={(_, next) => refs.set(next)}
          labels={{insert: t("Insert field"), remove: t("Remove"), search: t("Search fields"), empty: t("No fields")}} />
      </Sample>
      <Sample title="ContextSwitcher">
        <E.ContextSwitcher segments={[
          {id: "team", label: t("Team"), icon: "users-round", search: t("Find team"), items: [
            {id: "design", label: t("Design")}, {id: "qa", label: t("Quality")},
          ]},
          {id: "channel", label: t("Channel"), icon: "layers", items: [
            {id: "draft", label: t("Drafts")}, {id: "public", label: t("Published")},
          ]},
        ]} value={context()} empty={t("No matches")} onChange={(id, value) => context.set({...context(), [id]: value})} />
      </Sample>
      <Sample title="DateRangePicker">
        <E.DateRangePicker clearLabel={t("Clear date")} label={t("Report dates")} value={dates()} onChange={dates.set}
          presets={[{label: t("Sprint 1"), range: ["2026-01-05", "2026-01-16"]}, {label: t("Sprint 2"), range: ["2026-01-19", "2026-01-30"]}]}
          apply={{label: t("Apply"), run: range => report.set(lang === "zh" ? "报告范围：" + range.join(" 至 ") : "Report from " + range.join(" to "))}} />
        <If when={report()}><Text class="text-sm text-muted-foreground">{report()}</Text></If>
      </Sample>
      <Sample title="Agenda">
        <E.Agenda title={schedule()} now="10:45" items={[
          {id: "sync", time: "09:00", label: t("Team sync"), past: true, notes: [t("Approved the new type scale")]},
          {id: "review", time: "11:00", label: t("Design review"), people: ["Ada", "Lin"], detail: t("Look at board annotations"),
            action: {id: "prepare", label: t("Prepare notes"), icon: "file-text", run: () => schedule.set(t("Notes ready"))}},
        ]} />
      </Sample>
    </View>
  );
}
