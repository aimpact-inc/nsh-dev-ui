import { DevText as Text } from "dev-ui";
import { signal, View } from "nsh";
import { scheme, changeScheme } from "./Appearance.tsx";
import * as UI from "dev-ui";
import { Chip, Row } from "../../src/parts.tsx";
import { Sample } from "./Sample.tsx";
import { lang, t } from "./language.ts";

export function Data() {
  const limit = signal(50);
  const date = signal<string | null>(null);
  const range = signal<[string | null, string | null] | null>(null);
  const pause = signal(true);
  const month = signal(false);
  const short = signal(false);
  const now = signal(900000);
  const events = signal<UI.CalendarEvent[]>([
    {id: "standup", label: t("Daily sync"), day: "Mon", start: 540, end: 570, people: ["Ada", "Alex"]},
    {id: "critique", label: t("Design"), day: "Tue", start: 600, end: 690},
    {id: "sprint", label: t("Plan"), day: "Tue", start: 645, end: 735},
    {id: "qa", label: t("Test build"), day: "Wed", start: 780, end: 840},
    {id: "review", label: t("Review"), day: "Thu", start: 855, end: 945},
    {id: "retro", label: t("Retro"), day: "Fri", start: 960, end: 1020},
  ]);
  const message = signal(t("Weekly summary"));
  const series = [
    { id: "now", label: t("Current"), values: [3, 7, 5, 9, 10, 8, 14], projectedFrom: 5, value: "14" },
    { id: "last", label: t("Previous"), values: [4, 5, 3, 6, 6, 7, 9], value: "9" },
  ];
  const days = (["Mon","Tue","Wed","Thu","Fri","Sat","Sun"] as const).map(id => ({id, label: t(id)}));
  const show = (v: string) => message.set(v);
  return (
    <View class="gap-4">
      <Row title={t("Reports")} detail={message()} />
      <Sample title="LineChart">
        <UI.LineChart label={t("Completed tasks")} testID="completions" projectionLabel={t("Forecast")}
          navigate={{previous: t("Previous day"), next: t("Next day")}} labels={days.slice(short() ? -3 : 0).map(d => d.label)}
          series={series.map(s => ({...s, values: s.values.slice(short() ? -3 : 0),
            projectedFrom: s.projectedFrom === undefined ? undefined : short() ? 1 : s.projectedFrom}))}
          controls={[{id: "period", icon: "calendar-days", label: short() ? t("Full week") : t("Last 3 days"), run: () => short.set(!short())}]} />
      </Sample>
      <Sample title="StatCards">
        <UI.StatCards stats={[
          {id: "reviews", icon: "git-pull-request", label: t("Reviews"), value: month() ? "154" : "46", trend: "up",
            delta: month() ? "13%" : "21%", values: month() ? [28, 29, 36, 46, 39, 42] : [4, 8, 4, 6, 7, 9, 8]},
          {id: "merged", icon: "git-branch", label: t("Merged"), color: "#24a78c", value: month() ? "96" : "32",
            trend: month() ? "down" : "up", delta: month() ? "2%" : "6%", values: month() ? [21, 32, 31, 26, 24] : [2, 6, 5, 4, 3, 6, 6]},
        ]} period={month() ? "month" : "week"} compare={t(month() ? "vs previous month" : "vs previous week")}
          periods={[{id: "week", label: t("7 days"), run: () => month.set(false)}, {id: "month", label: t("30 days"), run: () => month.set(true)}]} />
      </Sample>
      <Sample title="HealthScore">
        <UI.HealthScore score={87} label={t("Project health")} verdict={t("Healthy")} change={t("+5 this week")} weakestLabel={t("Weakest")}
          factors={[
            {id: "tests", label: t("Test coverage"), detail: t("84% of statements"), figure: "84%", points: 42, maximum: 50, onTrack: false},
            {id: "build", label: t("Stable builds"), detail: t("9 of 10 builds passed"), figure: "90%", points: 45, maximum: 50, onTrack: true},
          ]} next={{id: "coverage", label: t("Inspect uncovered files"), icon: "file-code", run: () => show(t("Coverage requested"))}} />
      </Sample>
      <Sample title="SetLimit">
        <UI.SetLimit label={t("Monthly cap")} inputLabel={t("Edit cap")} step={5} limit={limit()} max={100} spent={23} forecast={45}
          forecastLabel={t("Projected spend")} warning={t("Projected spend exceeds the cap")} format={v => "$" + v} onChange={v => limit.set(v)}
          pause={{label: t("Pause at cap"), checked: pause(), onChange: checked => pause.set(checked)}} />
      </Sample>
      <Sample title="DatePicker">
        <UI.DatePicker label={t("Choose a date")} value={date()} onChange={v => date.set(v)}
          typing={{today: "2026-12-14", placeholder: t("Try tomorrow or in 2 weeks"), invalid: t("Enter a valid date")}}
          clearLabel={t("Clear date")} presets={[{label: t("Today"), value: "2026-12-14"}, {label: t("Next week"), value: "2026-12-21"}]} />
        <UI.DatePicker range label={t("Choose a range")} value={range()} onChange={v => range.set(v)}
          clearLabel={t("Clear date")} presets={[{label: t("Work week"), value: ["2026-12-14", "2026-12-18"]}]} />
      </Sample>
      <Sample title="EventCalendar">
        <UI.EventCalendar days={days.slice(0, 5)} hours={[540, 1020]} duration={30}
          views={{day: t("Day"), week: t("Week")}} now={{day: "Tue", start: 780}} events={events()}
          details={e => [{id: "prep", label: t("Prep notes"), run: () => show(lang === "zh" ? e.label + "的会前笔记" : "Notes for " + e.label)}]}
          moveLabels={{earlier: t("Earlier"), later: t("Later")}}
          onMove={(id, next) => events.set(events().map(e => e.id === id ? {...e, ...next, end: next.start + e.end - e.start} : e))}
          create={{label: t("New event"), name: t("Event name"), cancel: t("Discard"), save: t("Save event"), onAdd: (label, slot) =>
            events.set([...events(), {id: "added-" + events().length, label, ...slot, end: slot.start + 30}])}}
          onOpen={id => show(lang === "zh" ? events().find(e => e.id === id)?.label ?? id : id)} suggestLabel={t("Find time")}
          onSuggest={slot => show(lang === "zh"
            ? slot ? days.find(d => d.id === slot.day)?.label + " 第 " + slot.start + " 分钟" : "没有空档"
            : slot ? slot.day + " at minute " + slot.start : "No room")} />
      </Sample>
      <Sample title="MeetingCard">
        <UI.MeetingCard title={t("Review")} start={0} end={3600000} now={now()} time="12:00 – 13:00" countdown={ms => lang === "zh" ? ms / 60000 + " 分钟后开始" : "In " + ms / 60000 + " min"}
          inProgress={t("In progress")} finished={lang === "zh" ? "已结束" : t("Complete")} join={{id: "join", label: t("Join"), run: () => show(t("Join requested"))}}
          people={["Ada", "Alex", "Jordan", "You"].map(id => ({id, label: id === "You" ? t("You") : id}))}
          menu={{label: t("Meeting actions"), actions:[
            {id: "before", label: t("Before"), run: () => now.set(-600000)}, {id: "live", label: t("Live"), run: () => now.set(900000)},
            {id: "after", label: t("After"), run: () => now.set(3600000)},
          ]}} />
      </Sample>
    </View>
  );
}

export function Collaboration() {
  const options = [{id: "team", label: t("Team")}, {id: "solo", label: t("Personal")}];
  const active = signal("team");
  const query = signal("");
  const form = signal<Record<string,string>>({name: "", notes: "", access: "team"});
  const scope = signal<string | undefined>();
  const sources: UI.Option[] = [
    {id: "files", icon: "files", label: t("Files")}, {id: "reviews", icon: "git-pull-request", label: t("Reviews")},
  ];
  const resolved = signal(false);
  const banner = signal(true);
  const answer = signal("");
  const comments = signal<UI.Comment[]>([]);
  const notifications = signal<UI.NotificationItem[]>([
    {id: "one", label: t("Review ready"), read: false, icon: "git-pull-request", time: t("2 min ago"), tone: "ok"},
    {id: "two", label: t("New comment"), read: false, icon: "message-circle", detail: t("Alex asked about the release."), tone: "accent"},
  ]);
  function mark(id: string, read: boolean) {
    notifications.set(notifications().map(n => n.id === id ? {...n, read} : n));
  }
  const message = signal("");
  const show = (s: string) => message.set(s);
  return (
    <View class="gap-4">
      <Row title={t("Workspace")} detail={message()} />
      <Sample title="SegmentedControl">
        <UI.SegmentedControl options={options} label={t("Scope")} value={active()} onChange={id => active.set(id)} />
      </Sample>
      <Sample title="SearchInput">
        <UI.SearchInput query={query()} placeholder={t("Find a review")} recent={[t("Last review")]} answer={answer()}
          sources={sources} scope={scope()} onScopeChange={id => scope.set(id)} clearLabel={t("Clear query")} empty={t("No matching reviews")}
          results={[{id: "files", label: "Review notes.md"}, {id: "reviews", label: t("Last review")}]
            .filter(r => (!scope() || scope() === r.id) && r.label.toLowerCase().includes(query().toLowerCase()))
            .map(r => ({ ...r, detail: sources.find(s => s.id === r.id)?.label, run: () => show((lang === "zh" ? "已打开 " : "Opened ") + r.label) }))}
          onChange={v => { query.set(v); answer.set(""); }}
          onSearch={q => answer.set(lang === "zh"
            ? "正在" + [...sources, ...options].find(o => o.id === (scope() ?? active()))!.label + "中搜索“" + q + "”"
            : "Searching " + (scope() ?? active()) + " for " + q)} />
      </Sample>
      <Sample title="Form">
        <UI.Form fields={[
          {id: "name", label: t("Project name"), value: form().name!, maxLength: 40, validate: s => s.trim() ? undefined : t("Name required")},
          {id: "notes", label: t("Project notes"), detail: t("What should the agent check?"), value: form().notes!, multiline: true, maxLength: 100},
          {id: "access", label: t("Visibility"), value: form().access!, choices: [
            {id: "team", label: t("Everyone"), icon: "users-round"}, {id: "solo", label: t("Only me"), icon: "lock-keyhole"},
          ]},
        ]} onChange={(id, text) => form.set({...form(), [id]: text})}
          errorLabel={t("Could not save. Please try again.")}
          draft={{id: "draft", label: lang === "zh" ? "起草" : t("Draft"), run: async () => form.set({...form(), name: t("Review assistant"), notes: t("Check coverage and dependencies.")})}}
          submitLabel={t("Create")} onSubmit={() => show(lang === "zh" ? "已创建 " + form().name + (form().access === "solo" ? " · 私有" : "")
            : "Created " + form().name + (form().access === "solo" ? " · Private" : ""))} />
      </Sample>
      <Sample title="Comments">
        <UI.Comments comments={comments()} placeholder={t("Leave a comment")} sendLabel={t("Post")} mentions={["Ada", "Alex"]}
          agree={{label: t("Agree"), undo: t("Undo agreement"), onChange: (id, value) => comments.set(comments().map(c =>
            c.id === id ? {...c, agreed: value, agreements: value ? 1 : 0} : c))}}
          thread={{resolved: resolved(), resolve: t("Resolve"), reopen: t("Reopen"), onChange: v => resolved.set(v)}}
          onSend={text => comments.set([...comments(), {id: String(comments().length), author: t("You"), time: t("Just now"), text}])} />
      </Sample>
      <Sample title="Notifications">
        <UI.Notifications items={notifications()} unreadLabel={t("Unread")} markLabel={t("Mark all read")} empty={t("All caught up")}
          toggle={{markRead: t("Mark read"), markUnread: t("Mark unread"), onChange: mark}} onOpen={id => {
            mark(id, true);
            show(lang === "zh" ? "已打开 " + notifications().find(n => n.id === id)?.label : "Opened " + id);
          }}
          onMarkAll={() => notifications.set(notifications().map(n => ({...n, read: true})))} />
      </Sample>
      <Sample title="ProfileMenu">
        <UI.ProfileMenu name="Ada" email="ada@example.org" workspace={active()} workspaces={options} onSwitch={id => active.set(id)}
          theme={{label: t("Appearance"), choices: [
            {id: "system", label: t("Auto"), icon: "monitor"}, {id: "light", label: t("Light"), icon: "sun"}, {id: "dark", label: t("Dark"), icon: "moon"},
          ], value: scheme(), onChange: changeScheme}}
          shortcuts={{label: t("Keyboard shortcuts"), items: [{id: "commands", label: t("Show commands"), detail: "Ctrl K"}]}}
          actions={[{id: "settings", label: t("Settings"), icon: "settings", run: () => show(t("Settings requested"))}]} />
      </Sample>
      <Sample title="Banner">
        <If when={banner()} else={<Chip label={t("Show banner")} onPress={() => banner.set(true)} />}>
          <UI.Banner title={t("Review complete")} message={t("All checks passed.")} tone="success"
            art={<UI.Icon name="git-pull-request" class="text-success" size={30} />}
            dismiss={{id: "hide", label: t("Hide banner"), run: () => banner.set(false)}} />
        </If>
      </Sample>
      <Sample title="Tooltip">
        <UI.Tooltip label={t("Show commands")} shortcut="Ctrl K" delay={240}><Chip label={t("Commands")} icon="command" onPress={() => show(t("Commands requested"))} /></UI.Tooltip>
      </Sample>
      <Sample title="ContextMenu">
        <UI.ContextMenu items={[{id: "ask", label: t("Ask agent"), icon: "bot", items: [{id: "summarize", label: t("Summarize")}]},
          {id: "inspect", label: t("Inspect project"), icon: "eye"}, {id: "archived", label: t("Archive"), icon: "archive", disabled: true}]}
          onSelect={id => show(lang === "zh" ? id === "summarize" ? "总结" : "查看项目" : id)}>
          <View class="flex-row items-center gap-2 rounded-lg bg-muted p-3">
            <UI.Icon name="mouse-pointer-2" class="text-muted-foreground" />
            <Text class="text-sm text-foreground">{t("Right-click or hold for actions")}</Text>
          </View>
        </UI.ContextMenu>
      </Sample>
    </View>
  );
}
