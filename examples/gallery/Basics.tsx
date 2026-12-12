import { DevText as Text } from "dev-ui";
import { signal, View } from "nsh";
import * as UI from "dev-ui";
import { Chip, Row } from "../../src/parts.tsx";
import { Sample } from "./Sample.tsx";

export function Data() {
  const limit = signal(50);
  const date = signal<string | null>(null);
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
      <Sample title="LineChart"><UI.LineChart labels={days.map(d => d.label)} series={series} /></Sample>
      <Sample title="StatCards"><UI.StatCards stats={series} /></Sample>
      <Sample title="HealthScore">
        <UI.HealthScore score={87} label="Project health" factors={[{id: "tests", label: "Test coverage", detail: "84% of statements"}]} />
      </Sample>
      <Sample title="SetLimit">
        <UI.SetLimit label="Monthly cap" step={5} limit={limit()} max={100} spent={23} forecast={45}
          format={v => "$" + v} onChange={v => limit.set(v)} />
      </Sample>
      <Sample title="DatePicker">
        <UI.DatePicker label="Choose a date" value={date()} onChange={v => date.set(v)}
          presets={[{ label: "Demo date", value: "2026-12-14" }]} />
      </Sample>
      <Sample title="EventCalendar">
        <UI.EventCalendar days={days} hours={[540, 1020]} duration={30}
          events={[{id: "standup", label: "Daily sync", day: "Mon", start: 540, end: 570}]}
          onOpen={show} suggestLabel="Find time" onSuggest={slot => show(slot ? slot.day + " at minute " + slot.start : "No room")} />
      </Sample>
      <Sample title="MeetingCard">
        <UI.MeetingCard title="Review" start={0} end={1000} now={600} countdown={ms => String(ms)}
          inProgress="In progress" finished="Complete" join={{id: "join", label: "Join", run: () => show("Join requested")}} />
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
