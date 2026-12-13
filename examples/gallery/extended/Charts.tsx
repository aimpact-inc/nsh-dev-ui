import { signal, View } from "nsh";
import { DevText as Text } from "dev-ui";
import * as E from "dev-ui/extended";
import { Sample } from "../Sample.tsx";

const nav = { previous: "Earlier", next: "Later" };
const labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const metrics = [
  {id: "latency", label: "Speed", value: 84, baseline: 72},
  {id: "cost", label: "Efficiency", value: 61, baseline: 68},
  {id: "coverage", label: "Coverage", value: 96, baseline: 84},
  {id: "quality", label: "Quality", value: 87, baseline: 75},
  {id: "stability", label: "Stability", value: 93, baseline: 88},
];
const group = [{id: "fast", label: "Quick"}, {id: "deep", label: "Detailed"}];

export function ChartsSamples() {
  const stacked = signal(false);
  const inspected = signal("");
  const page = signal("");
  const proposed = signal(false);
  const applied = signal(false);
  const days = Array.from({length: 112}, (_, i) => new Date(Date.UTC(2026, 0, 5 + i)).toISOString().slice(0, 10));
  return (
    <View class="gap-4">
      <Sample title="BarChart">
        <E.BarChart title="Completed runs" nav={nav} series={group} stacked={stacked()}
          actions={[{id: "layout", label: stacked() ? "Group bars" : "Stack bars", icon: "layers", run: () => stacked.set(!stacked())}]}
          bars={labels.map((day, i) => ({label: day, id: day, values: [[12,18,8,9,16,20,24][i]!, [9,4,11,17,6,14,9][i]!]}))} />
      </Sample>
      <Sample title="DonutChart">
        <E.DonutChart title="Tokens" segments={[
          {id: "a", label: "Input", value: 1550}, {id: "b", label: "Tools", value: 820}, {id: "c", label: "Output", value: 630},
        ]} />
      </Sample>
      <Sample title="RadarChart">
        <E.RadarChart title="Run quality" labels={{current: "This run", baseline: "Previous run"}} max={100} weakBelow={70} axes={metrics} />
      </Sample>
      <Sample title="RadialGoals">
        <E.RadialGoals title="Sprint goals" goals={[
          {id: "tests", label: "Write regression tests", value: 17, target: 20, unit: "tests"},
          {id: "reviews", label: "Finish reviews", value: 11, target: 10, unit: "pull requests"},
        ]} />
      </Sample>
      <Sample title="FunnelChart">
        <E.FunnelChart title="Review funnel" stages={["Opened", "Reviewed", "Merged"]}
          views={[{id: "week", label: "This week", values: [160, 120, 90]}, {id: "day", label: "Today", values: [20, 16, 8]}]}
          shareLabel="From previous" startLabel="All requests" />
      </Sample>
      <Sample title="ScatterChart">
        <E.ScatterChart title="Review outcomes" xTitle="Time (s)" yTitle="Quality (%)" nav={{previous: "Previous run", next: "Next run"}}
          series={group} points={Array.from({length: 17}, (_, i) => ({
            id: "Run " + (i + 101), series: i % 2 ? "deep" : "fast", x: (i * 13) % 30 + 4,
            y: 68 + ((i * 17 + 3) % 30), size: i % 7,
          }))} ask={{label: "Inspect", run: q => inspected.set("Inspecting " + q.id)}} />
        <If when={inspected()}><Text class="text-sm text-foreground">{inspected()}</Text></If>
      </Sample>
      <Sample title="ActivityHeatmap">
        <E.ActivityHeatmap title="Workspace activity" labels={days} nav={{previous: "Previous day", next: "Next day"}}
          series={[{id: "review", label: "Reviews", unit: "reviews", values: days.map((_, i) => i % 7 === 6 ? 0 : (i * 13) % 11)},
            {id: "commit", label: "Commits", unit: "commits", values: days.map((_, i) => (i * 7) % 13)}]} />
      </Sample>
      <Sample title="MetricInsight">
        <E.MetricInsight title="Median duration" nav={nav} explain="Explain trend"
          ranges={[{id: "week", label: "Week", labels, value: "20 s", change: "−16%", points: [26,21,22,15,16,20,20],
            insight: "Reusing the build cache shortened setup."},
            {id: "quarter", label: "Quarter", labels: ["Jan", "Feb", "Mar"], value: "25 s", change: "+4%",
              points: [22,24,25], insight: "Longer test runs offset faster setup."}]}
          drivers={[{id: "setup", label: "Setup", value: 20}, {id: "test", label: "Tests", value: 80}]} />
      </Sample>
      <Sample title="TopPages">
        <E.TopPages title="Documentation" labels={{views: "Views", change: "Change"}} pages={[
          {id: "guides", label: "Guides", path: "/guides", views: 720, change: -3},
          {id: "examples", label: "Examples", path: "/examples", views: 400, change: 24},
        ]} onOpen={p => page.set(p.path)} />
        <If when={page()}><Text class="text-sm text-muted-foreground">Selected {page()}</Text></If>
      </Sample>
      <Sample title="ScoreBreakdown">
        <E.ScoreBreakdown title="Review readiness" previous="Previously 71" factors={[
          {id: "checks", label: "Checks", weight: 60, earned: 56, detail: "Two checks skipped"},
          {id: "notes", label: "Notes", weight: 40, earned: applied() ? 40 : 24, detail: "Summarize the release",
            improve: applied() ? undefined : {id: "fix", label: "Improve notes", run: () => proposed.set(true)}},
        ]} proposal={!proposed() ? undefined : {text: "Include a release outline", change: "+16 points",
          apply: {id: "apply", label: "Apply outline", run: () => { applied.set(true); proposed.set(false); }}}} />
      </Sample>
    </View>
  );
}
