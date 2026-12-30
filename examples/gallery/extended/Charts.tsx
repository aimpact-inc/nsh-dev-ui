import { signal, View } from "nsh";
import { DevText as Text } from "dev-ui";
import * as E from "dev-ui/extended";
import { Sample } from "../Sample.tsx";
import { lang, t } from "../language.ts";

const nav = { previous: t("Earlier"), next: t("Later") };
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const labels = days.map(day => t(day));
const metrics = [
  {id: "latency", label: t("Speed"), value: 84, baseline: 72},
  {id: "cost", label: t("Efficiency"), value: 61, baseline: 68},
  {id: "coverage", label: t("Coverage"), value: 96, baseline: 84},
  {id: "quality", label: t("Quality"), value: 87, baseline: 75},
  {id: "stability", label: t("Stability"), value: 93, baseline: 88},
];
const group = [{id: "fast", label: t("Quick")}, {id: "deep", label: t("Detailed")}];

export function ChartsSamples() {
  const stacked = signal(false);
  const inspected = signal("");
  const page = signal("");
  const proposed = signal(false);
  const applied = signal(false);
  const dates = Array.from({length: 112}, (_, i) => new Date(Date.UTC(2026, 0, 5 + i)).toISOString().slice(0, 10));
  return (
    <View class="gap-4">
      <Sample title="BarChart">
        <E.BarChart title={t("Completed runs")} nav={nav} series={group} stacked={stacked()}
          actions={[{id: "layout", label: stacked() ? t("Group bars") : t("Stack bars"), icon: "layers", run: () => stacked.set(!stacked())}]}
          bars={days.map((day, i) => ({label: t(day), id: day, values: [[12,18,8,9,16,20,24][i]!, [9,4,11,17,6,14,9][i]!]}))} />
      </Sample>
      <Sample title="DonutChart">
        <E.DonutChart title={t("Tokens")} segments={[
          {id: "a", label: t("Input"), value: 1550}, {id: "b", label: t("Tools"), value: 820}, {id: "c", label: t("Output"), value: 630},
        ]} />
      </Sample>
      <Sample title="RadarChart">
        <E.RadarChart title={t("Run quality")} labels={{current: t("This run"), baseline: t("Previous run")}} max={100} weakBelow={70} axes={metrics} />
      </Sample>
      <Sample title="RadialGoals">
        <E.RadialGoals title={t("Sprint goals")} goals={[
          {id: "tests", label: t("Write regression tests"), value: 17, target: 20, unit: t("tests")},
          {id: "reviews", label: t("Finish reviews"), value: 11, target: 10, unit: t("pull requests")},
        ]} />
      </Sample>
      <Sample title="FunnelChart">
        <E.FunnelChart title={t("Review funnel")} stages={[t("Opened"), t("Reviewed"), t("Merged")]}
          views={[{id: "week", label: t("This week"), values: [160, 120, 90]}, {id: "day", label: t("Today"), values: [20, 16, 8]}]}
          shareLabel={t("From previous")} startLabel={t("All requests")} />
      </Sample>
      <Sample title="ScatterChart">
        <E.ScatterChart title={t("Review outcomes")} xTitle={t("Time (s)")} yTitle={t("Quality (%)")} nav={{previous: t("Previous run"), next: t("Next run")}}
          series={group} points={Array.from({length: 17}, (_, i) => ({
            id: "Run " + (i + 101), label: lang === "zh" ? "运行 " + (i + 101) : undefined, series: i % 2 ? "deep" : "fast", x: (i * 13) % 30 + 4,
            y: 68 + ((i * 17 + 3) % 30), size: i % 7,
          }))} ask={{label: t("Inspect"), run: q => inspected.set(lang === "zh" ? "正在查看" + q.label : "Inspecting " + q.id)}} />
        <If when={inspected()}><Text class="text-sm text-foreground">{inspected()}</Text></If>
      </Sample>
      <Sample title="ActivityHeatmap">
        <E.ActivityHeatmap title={t("Workspace activity")} labels={dates} nav={{previous: t("Previous day"), next: t("Next day")}}
          series={[{id: "review", label: t("Reviews"), unit: t("reviews"), values: dates.map((_, i) => i % 7 === 6 ? 0 : (i * 13) % 11)},
            {id: "commit", label: t("Commits"), unit: t("commits"), values: dates.map((_, i) => (i * 7) % 13)}]} />
      </Sample>
      <Sample title="MetricInsight">
        <E.MetricInsight title={t("Median duration")} nav={nav} explain={t("Explain trend")}
          ranges={[{id: "week", label: t("Week"), labels, value: t("20 s"), change: "−16%", points: [26,21,22,15,16,20,20],
            insight: t("Reusing the build cache shortened setup.")},
            {id: "quarter", label: t("Quarter"), labels: [t("Jan"), t("Feb"), t("Mar")], value: t("25 s"), change: "+4%",
              points: [22,24,25], insight: t("Longer test runs offset faster setup.")}]}
          drivers={[{id: "setup", label: t("Setup"), value: 20}, {id: "test", label: t("Tests"), value: 80}]} />
      </Sample>
      <Sample title="TopPages">
        <E.TopPages title={t("Documentation")} labels={{views: t("Views"), change: t("Change")}} pages={[
          {id: "guides", label: t("Guides"), path: "/guides", views: 720, change: -3},
          {id: "examples", label: t("Examples"), path: "/examples", views: 400, change: 24},
        ]} onOpen={p => page.set(p.path)} />
        <If when={page()}><Text class="text-sm text-muted-foreground">{lang === "zh" ? "已选择 " : "Selected "}{page()}</Text></If>
      </Sample>
      <Sample title="ScoreBreakdown">
        <E.ScoreBreakdown title={t("Review readiness")} previous={t("Previously 71")} factors={[
          {id: "checks", label: t("Checks"), weight: 60, earned: 56, detail: t("Two checks skipped")},
          {id: "notes", label: t("Notes"), weight: 40, earned: applied() ? 40 : 24, detail: t("Summarize the release"),
            improve: applied() ? undefined : {id: "fix", label: t("Improve notes"), run: () => proposed.set(true)}},
        ]} proposal={!proposed() ? undefined : {text: t("Include a release outline"), change: t("+16 points"),
          apply: {id: "apply", label: t("Apply outline"), run: () => { applied.set(true); proposed.set(false); }}}} />
      </Sample>
    </View>
  );
}
