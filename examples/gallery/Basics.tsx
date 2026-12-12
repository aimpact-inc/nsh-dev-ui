import { DevText as Text } from "dev-ui";
import { signal, View } from "nsh";
import * as UI from "dev-ui";
import { Chip, Row } from "../../src/parts.tsx";
import { Sample } from "./Sample.tsx";

export function Data() {
  const limit = signal(50);
  const date = signal<string | null>(null);
  const range = signal<[string | null, string | null] | null>(null);
  const pause = signal(true);
  const month = signal(false);
  const short = signal(false);
  const now = signal(900000);
  const events = signal<UI.CalendarEvent[]>([
    {id: "standup", label: "Daily sync", day: "Mon", start: 540, end: 570, people: ["Ada", "Alex"]},
    {id: "critique", label: "Design", day: "Tue", start: 600, end: 690},
    {id: "sprint", label: "Plan", day: "Tue", start: 645, end: 735},
    {id: "qa", label: "Test build", day: "Wed", start: 780, end: 840},
    {id: "review", label: "Review", day: "Thu", start: 855, end: 945},
    {id: "retro", label: "Retro", day: "Fri", start: 960, end: 1020},
  ]);
  const message = signal("Weekly summary");
  const series = [
    { id: "now", label: "Current", values: [3, 7, 5, 9, 10, 8, 14], projectedFrom: 5, value: "14" },
    { id: "last", label: "Previous", values: [4, 5, 3, 6, 6, 7, 9], value: "9" },
  ];
  const days = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map(label => ({id: label, label}));
  const show = (v: string) => message.set(v);
  return (
    <View class="gap-4">
      <Row title="Reports" detail={message()} />
      <Sample title="LineChart">
        <UI.LineChart label="Completed tasks" testID="completions" projectionLabel="Forecast"
          navigate={{previous: "Previous day", next: "Next day"}} labels={days.slice(short() ? -3 : 0).map(d => d.label)}
          series={series.map(s => ({...s, values: s.values.slice(short() ? -3 : 0),
            projectedFrom: s.projectedFrom === undefined ? undefined : short() ? 1 : s.projectedFrom}))}
          controls={[{id: "period", icon: "calendar-days", label: short() ? "Full week" : "Last 3 days", run: () => short.set(!short())}]} />
      </Sample>
      <Sample title="StatCards">
        <UI.StatCards stats={[
          {id: "reviews", icon: "git-pull-request", label: "Reviews", value: month() ? "154" : "46", trend: "up",
            delta: month() ? "13%" : "21%", values: month() ? [28, 29, 36, 46, 39, 42] : [4, 8, 4, 6, 7, 9, 8]},
          {id: "merged", icon: "git-branch", label: "Merged", color: "#24a78c", value: month() ? "96" : "32",
            trend: month() ? "down" : "up", delta: month() ? "2%" : "6%", values: month() ? [21, 32, 31, 26, 24] : [2, 6, 5, 4, 3, 6, 6]},
        ]} period={month() ? "month" : "week"} compare={month() ? "vs previous month" : "vs previous week"}
          periods={[{id: "week", label: "7 days", run: () => month.set(false)}, {id: "month", label: "30 days", run: () => month.set(true)}]} />
      </Sample>
      <Sample title="HealthScore">
        <UI.HealthScore score={87} label="Project health" verdict="Healthy" change="+5 this week" weakestLabel="Weakest"
          factors={[
            {id: "tests", label: "Test coverage", detail: "84% of statements", figure: "84%", points: 42, maximum: 50, onTrack: false},
            {id: "build", label: "Stable builds", detail: "9 of 10 builds passed", figure: "90%", points: 45, maximum: 50, onTrack: true},
          ]} next={{id: "coverage", label: "Inspect uncovered files", icon: "file-code", run: () => show("Coverage requested")}} />
      </Sample>
      <Sample title="SetLimit">
        <UI.SetLimit label="Monthly cap" inputLabel="Edit cap" step={5} limit={limit()} max={100} spent={23} forecast={45}
          forecastLabel="Projected spend" warning="Projected spend exceeds the cap" format={v => "$" + v} onChange={v => limit.set(v)}
          pause={{label: "Pause at cap", checked: pause(), onChange: checked => pause.set(checked)}} />
      </Sample>
      <Sample title="DatePicker">
        <UI.DatePicker label="Choose a date" value={date()} onChange={v => date.set(v)}
          typing={{today: "2026-12-14", placeholder: "Try tomorrow or in 2 weeks", invalid: "Enter a valid date"}}
          presets={[{label: "Today", value: "2026-12-14"}, {label: "Next week", value: "2026-12-21"}]} />
        <UI.DatePicker range label="Choose a range" value={range()} onChange={v => range.set(v)}
          presets={[{label: "Work week", value: ["2026-12-14", "2026-12-18"]}]} />
      </Sample>
      <Sample title="EventCalendar">
        <UI.EventCalendar days={days.slice(0, 5)} hours={[540, 1020]} duration={30}
          views={{day: "Day", week: "Week"}} now={{day: "Tue", start: 780}} events={events()}
          details={e => [{id: "prep", label: "Prep notes", run: () => show("Notes for " + e.label)}]}
          moveLabels={{earlier: "Earlier", later: "Later"}}
          onMove={(id, next) => events.set(events().map(e => e.id === id ? {...e, ...next, end: next.start + e.end - e.start} : e))}
          create={{label: "New event", name: "Event name", cancel: "Discard", save: "Save event", onAdd: (label, slot) =>
            events.set([...events(), {id: "added-" + events().length, label, ...slot, end: slot.start + 30}])}}
          onOpen={show} suggestLabel="Find time" onSuggest={slot => show(slot ? slot.day + " at minute " + slot.start : "No room")} />
      </Sample>
      <Sample title="MeetingCard">
        <UI.MeetingCard title="Review" start={0} end={3600000} now={now()} time="12:00 – 13:00" countdown={ms => "In " + ms / 60000 + " min"}
          inProgress="In progress" finished="Complete" join={{id: "join", label: "Join", run: () => show("Join requested")}}
          people={["Ada", "Alex", "Jordan", "You"].map(label => ({id: label, label}))}
          menu={{label: "Meeting actions", actions:[
            {id: "before", label: "Before", run: () => now.set(-600000)}, {id: "live", label: "Live", run: () => now.set(900000)},
            {id: "after", label: "After", run: () => now.set(3600000)},
          ]}} />
      </Sample>
    </View>
  );
}

export function Collaboration() {
  const options = [{id: "team", label: "Team"}, {id: "solo", label: "Personal"}];
  const active = signal("team");
  const query = signal("");
  const name = signal("");
  const answer = signal("");
  const comments = signal<UI.Comment[]>([]);
  const read = signal(false);
  const message = signal("");
  const show = (s: string) => message.set(s);
  return (
    <View class="gap-4">
      <Row title="Workspace" detail={message()} />
      <Sample title="SegmentedControl">
        <UI.SegmentedControl options={options} label="Scope" value={active()} onChange={id => active.set(id)} />
      </Sample>
      <Sample title="SearchInput">
        <UI.SearchInput query={query()} placeholder="Find a review" recent={["Last review"]} answer={answer()}
          onChange={v => { query.set(v); answer.set(""); }} onSearch={q => answer.set("Searching " + active() + " for " + q)} />
      </Sample>
      <Sample title="Form">
        <UI.Form fields={[{id: "name", label: "Project name", value: name(), validate: s => s.trim() ? undefined : "Name required"}]}
          onChange={(_, text) => name.set(text)} draft={{id: "draft", label: "Draft", run: () => name.set("Review assistant")}}
          submitLabel="Create" onSubmit={() => show("Created " + name())} />
      </Sample>
      <Sample title="Comments">
        <UI.Comments comments={comments()} placeholder="Leave a comment" sendLabel="Post" mentions={["Ada", "Alex"]}
          onSend={text => comments.set([...comments(), {id: String(comments().length), author: "You", text}])} />
      </Sample>
      <Sample title="Notifications">
        <UI.Notifications items={[{id: "one", label: "Review ready", read: read()}]} unreadLabel="Unread" markLabel="Mark all read"
          onOpen={() => read.set(true)} onMarkAll={() => read.set(true)} />
      </Sample>
      <Sample title="ProfileMenu">
        <UI.ProfileMenu name="Ada" workspace={active()} workspaces={options} onSwitch={id => active.set(id)}
          actions={[{id: "settings", label: "Settings", run: () => show("Settings requested")}]} />
      </Sample>
      <Sample title="Banner"><UI.Banner title="Review complete" message="All checks passed." tone="success" /></Sample>
      <Sample title="Tooltip">
        <UI.Tooltip label="Show commands" shortcut="⌘K"><Chip label="Commands" onPress={() => show("Commands requested")} /></UI.Tooltip>
      </Sample>
      <Sample title="ContextMenu">
        <UI.ContextMenu items={[{id: "ask", label: "Ask agent", items: [{id: "summarize", label: "Summarize"}]}]} onSelect={show}>
          <Text class="p-3 text-sm text-foreground">Right-click or hold for actions</Text>
        </UI.ContextMenu>
      </Sample>
    </View>
  );
}
