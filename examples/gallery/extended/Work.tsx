import { signal, View } from "nsh";
import { DevText as Text } from "dev-ui";
import * as E from "dev-ui/extended";
import { Sample } from "../Sample.tsx";
import { lang, t } from "../language.ts";

export function WorkSamples() {
  const workspace = signal("review");
  const owner = signal("ada");
  const account = signal("");
  const selection = signal<string[]>([]);
  const tickets = signal<E.Ticket[]>([
    {id: "128", label: t("Missing preview"), question: t("How can I see the board?"), from: "Lee", priority: t("Urgent"), done: false},
    {id: "131", label: t("Weekly report"), question: t("Can I pick a date range?"), from: "Lin", done: false},
  ]);
  const cards = signal<readonly E.KanbanCard[]>([
    {id: "font", column: "todo", label: t("Align card titles"), tags: [t("Type")], owner: "Jin"},
    {id: "color", column: "todo", label: t("Review contrast"), priority: t("High"), owner: "Lin"},
    {id: "icons", column: "active", label: t("Update toolbar icons"), owner: "Ada", priority: t("Normal"),
      subtasks: [{label: t("Export vectors"), done: true}, {label: t("Check spacing"), done: false}]},
    {id: "tests", column: "done", label: t("Test zoom"), tags: [t("Canvas")], owner: "Lee"},
  ]);
  const role = signal("Viewer");
  const invited = signal<{id: string; label: string; role: string; pending?: string}[]>([]);
  const reactions = signal<E.Reaction[]>([
    {id: "agree", label: t("Agree"), count: 2, icon: "thumbs-up", mine: false, people: ["Ada", "Lin"]},
    {id: "star", label: t("Star"), count: 1, icon: "star", mine: true},
    {id: "quick", label: t("Fast"), count: 0, icon: "zap", mine: false},
  ]);
  return (
    <View class="gap-4">
      <Sample title="WorkspaceRail">
        <E.WorkspaceRail label={t("Workspace")} items={[
          {id: "review", label: t("Reviews"), badge: "3", icon: "git-pull-request"},
          {id: "library", label: t("Documents"), icon: "book-open"},
        ]} value={workspace()} onChange={workspace.set} labels={{expand: t("Expand rail"), collapse: t("Collapse rail"), recent: t("Recent")}}
          recent={[{id: "last", label: t("Board notes"), icon: "history", run: () => workspace.set("notes")}]} />
        <Text class="text-sm text-muted-foreground">{lang === "zh"
          ? "已打开" + (workspace() === "review" ? t("Reviews") : workspace() === "library" ? t("Documents") : t("Board notes"))
          : "Opened " + workspace()}</Text>
      </Sample>
      <Sample title="DetailsPanel">
        <E.DetailsPanel title={lang === "zh" ? "议题 #128" : "Issue #128"} kind={t("Task")} sections={[
          {id: "properties", label: t("Properties"), rows: [
            {id: "repo", label: t("Repository"), value: "design-system", icon: "git-branch"},
            {id: "owner", label: t("Reviewer"), select: {value: owner(), onChange: owner.set,
              options: [{id: "ada", label: "Ada"}, {id: "lin", label: "Lin"}]}},
          ]},
          {id: "labels", label: t("Labels"), collapsed: true, rows: [{id: "tags", label: t("Area"), tags: [t("Design"), t("Mobile")]}]},
        ]} />
      </Sample>
      <Sample title="AccountTable">
        <E.AccountTable labels={{all: t("All plans"), seats: t("seats"), empty: t("No accounts"), health: t("Health"), revenue: t("Monthly"), clear: t("Clear accounts")}}
          plans={[{id: "pro", label: "Pro"}, {id: "basic", label: t("Starter")}]} placeholder={t("Find account")}
          accounts={[
            {id: "a", label: "Studio North", seats: 12, plan: "pro", health: 89, revenue: "$240", detail: t("Renewal next month")},
            {id: "b", label: "Paper Co.", seats: 3, plan: "basic", health: 63, revenue: "$30"},
          ]} action={{label: t("Inspect account"), run: row => account.set(row.label)}} />
        <If when={account()}><Text class="text-sm text-foreground">{lang === "zh" ? "正在查看 " : "Inspecting "}{account()}</Text></If>
      </Sample>
      <Sample title="TaskTable">
        <E.TaskTable title={t("Latest runs")} tasks={[
          {id: "a", label: t("Run checks"), agent: "Ada", status: t("Passed"), updated: 1, cost: 0.12},
          {id: "b", label: t("Apply edits"), agent: "Lin", status: t("Running"), updated: 2, cost: 0.03},
          {id: "c", label: t("Archived run"), agent: "Lee", status: t("Closed"), updated: 0, cost: 0.02, disabled: true},
        ]} selected={selection()} onSelect={selection.set} formatTime={n => "12:0" + n} formatCost={n => "$" + n.toFixed(2)}
          labels={{cost: t("Cost"), name: t("Task"), updated: t("Updated"), all: t("Select all"), empty: t("No tasks"), selected: t("selected")}}
          actions={[{id: "clear", label: t("Clear selection"), run: () => selection.set([])}]} />
      </Sample>
      <Sample title="TicketList">
        <E.TicketList labels={{open: t("Waiting"), done: t("Resolved"), empty: t("No tickets"), reply: t("Write a reply"), send: t("Send reply")}}
          tickets={tickets()} onSend={(t, reply) => tickets.set(tickets().map(row => row.id === t.id ? {...row, done: true, reply} : row))} />
      </Sample>
      <Sample title="KanbanBoard">
        <E.KanbanBoard columns={[{id: "todo", label: t("To do")}, {id: "active", label: t("In progress"), limit: 2}, {id: "done", label: t("Done")}]}
          cards={cards()} onChange={cards.set} onAdd={(column, label) => cards.set([...cards(), {id: "new-" + cards().length, label, column, owner: t("You")}])}
          labels={{search: t("Find a card"), list: t("List"), board: t("Board"), add: t("Add card"), full: t("At capacity"), title: t("Card title"),
            save: t("Save card"), close: t("Close card"), move: t("Move card"), up: t("Move up"), down: t("Move down")}} />
      </Sample>
      <Sample title="InviteToCollaborate">
        <E.InviteToCollaborate title={t("Share the board")} members={invited()} role={role()} onRole={role.set}
          roles={[{id: "Viewer", label: t("Viewer")}, {id: "Editor", label: t("Editor")}]} suggestions={["ada@example.org", "lin@example.org"]}
          labels={{placeholder: t("Example address"), add: t("Add address"), remove: t("Remove"), duplicate: t("Already listed"), invalid: t("Check the address"), send: t("Simulate invite")}}
          onSend={(emails, current) => invited.set([...invited(), ...emails.map(id => ({
            id, label: id, role: current === "Editor" ? t("Editor") : t("Viewer"), pending: t("Pending"),
          }))])} />
      </Sample>
      <Sample title="Reactions">
        <E.Reactions author="Ada" text={t("Ready for a final review.")} time={t("5 min ago")} add={t("More reactions")}
          items={reactions()} onChange={reactions.set} />
      </Sample>
    </View>
  );
}
