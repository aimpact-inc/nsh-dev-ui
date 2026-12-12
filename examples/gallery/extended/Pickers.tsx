import { signal, View } from "nsh";
import { DevText as Text } from "dev-ui";
import * as E from "dev-ui/extended";
import { Sample } from "../Sample.tsx";

export function PickersSamples() {
  const country = signal("JP");
  const exchange = signal<E.Exchange>({from: "USD", to: "TWD", amount: 25});
  const filters = signal<E.FilterRule[]>([]);
  const refs = signal<E.DataRef[]>([]);
  const context = signal<Record<string,string>>({team: "design", channel: "draft"});
  const dates = signal<[string | null, string | null] | null>(null);
  const report = signal("");
  const schedule = signal("Today");
  const results = [{id: "a", label: "Polish icons", stage: "open"}, {id: "b", label: "Align labels", stage: "done"}];
  const status = signal("");
  return (
    <View class="gap-4">
      <Sample title="CountrySelect">
        <E.CountrySelect label="Region" placeholder="Find a region" empty="No region found" value={country()} onChange={country.set}
          countries={[{code: "JP", name: "Japan", currency: "JPY"}, {code: "NZ", name: "New Zealand", currency: "NZD"},
            {code: "CA", name: "Canada", currency: "CAD"}, {code: "KR", name: "South Korea", currency: "KRW"}]} />
      </Sample>
      <Sample title="CurrencyConverter">
        <E.CurrencyConverter labels={{from: "Pay", to: "Receive", swap: "Swap", unavailable: "No rate"}}
          currencies={[{code: "USD", rate: 1}, {code: "TWD", rate: 32}, {code: "JPY", rate: 150, decimals: 0}]}
          updated="Illustrative rates" value={exchange()} onChange={exchange.set} />
      </Sample>
      <Sample title="FilterMenu">
        <E.FilterMenu fields={[{id: "stage", label: "Stage", icon: "activity", options: [
          {id: "open", label: "Open"}, {id: "done", label: "Completed"},
        ]}]} value={filters()} onChange={filters.set}
          labels={{add: "Add filter", is: "is", isNot: "is not", clear: "Clear filters", remove: "Remove", empty: "No tasks"}}
          results={results.filter(r => filters().every(f => f.negate ? r.stage !== f.value : r.stage === f.value))
            .map(r => ({...r, run: () => status.set("Selected " + r.label)}))} />
        <If when={status()}><Text class="text-sm text-muted-foreground">{status()}</Text></If>
      </Sample>
      <Sample title="DataPicker">
        <E.DataPicker fields={[{id: "summary", label: "Message", refs: refs()}]}
          sources={[{id: "pr", label: "Pull request", icon: "git-pull-request", fields: [
            {name: "title", type: "text", sample: "Adjust spacing"}, {name: "number", type: "number", sample: "128"},
          ]}]} onChange={(_, next) => refs.set(next)}
          labels={{insert: "Insert field", remove: "Remove", search: "Search fields", empty: "No fields"}} />
      </Sample>
      <Sample title="ContextSwitcher">
        <E.ContextSwitcher segments={[
          {id: "team", label: "Team", icon: "users-round", search: "Find team", items: [
            {id: "design", label: "Design"}, {id: "qa", label: "Quality"},
          ]},
          {id: "channel", label: "Channel", icon: "layers", items: [
            {id: "draft", label: "Drafts"}, {id: "public", label: "Published"},
          ]},
        ]} value={context()} empty="No matches" onChange={(id, value) => context.set({...context(), [id]: value})} />
      </Sample>
      <Sample title="DateRangePicker">
        <E.DateRangePicker label="Report dates" value={dates()} onChange={dates.set}
          presets={[{label: "Sprint 1", range: ["2026-01-05", "2026-01-16"]}, {label: "Sprint 2", range: ["2026-01-19", "2026-01-30"]}]}
          apply={{label: "Apply", run: range => report.set("Report from " + range.join(" to "))}} />
        <If when={report()}><Text class="text-sm text-muted-foreground">{report()}</Text></If>
      </Sample>
      <Sample title="Agenda">
        <E.Agenda title={schedule()} now="10:45" items={[
          {id: "sync", time: "09:00", label: "Team sync", past: true, notes: ["Approved the new type scale"]},
          {id: "review", time: "11:00", label: "Design review", people: ["Ada", "Lin"], detail: "Look at board annotations",
            action: {id: "prepare", label: "Prepare notes", icon: "file-text", run: () => schedule.set("Notes ready")}},
        ]} />
      </Sample>
    </View>
  );
}
