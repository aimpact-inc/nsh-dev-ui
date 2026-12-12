import { signal, View } from "nsh";
import { DevText as Text } from "dev-ui";
import * as E from "dev-ui/extended";
import { Sample } from "../Sample.tsx";

export function WorkSamples() {
  const workspace = signal("review");
  const owner = signal("ada");
  const account = signal("");
  const selection = signal<string[]>([]);
  const tickets = signal<E.Ticket[]>([
    {id: "128", label: "Missing preview", question: "How can I see the board?", from: "Lee", priority: "Urgent", done: false},
    {id: "131", label: "Weekly report", question: "Can I pick a date range?", from: "Lin", done: false},
  ]);
  const cards = signal<readonly E.KanbanCard[]>([
    {id: "font", column: "todo", label: "Align card titles", tags: ["Type"], owner: "Jin"},
    {id: "color", column: "todo", label: "Review contrast", priority: "High", owner: "Lin"},
    {id: "icons", column: "active", label: "Update toolbar icons", owner: "Ada", priority: "Normal",
      subtasks: [{label: "Export vectors", done: true}, {label: "Check spacing", done: false}]},
    {id: "tests", column: "done", label: "Test zoom", tags: ["Canvas"], owner: "Lee"},
  ]);
  const role = signal("Viewer");
  const invited = signal<{id: string; label: string; role: string; pending?: string}[]>([]);
  const reactions = signal<E.Reaction[]>([
    {id: "agree", label: "Agree", count: 2, icon: "thumbs-up", mine: false, people: ["Ada", "Lin"]},
    {id: "star", label: "Star", count: 1, icon: "star", mine: true},
    {id: "quick", label: "Fast", count: 0, icon: "zap", mine: false},
  ]);
  return (
    <View class="gap-4">
      <Sample title="WorkspaceRail">
        <E.WorkspaceRail label="Workspace" items={[
          {id: "review", label: "Reviews", badge: "3", icon: "git-pull-request"},
          {id: "library", label: "Documents", icon: "book-open"},
        ]} value={workspace()} onChange={workspace.set} labels={{expand: "Expand rail", collapse: "Collapse rail", recent: "Recent"}}
          recent={[{id: "last", label: "Board notes", icon: "history", run: () => workspace.set("notes")}]} />
        <Text class="text-sm text-muted-foreground">Opened {workspace()}</Text>
      </Sample>
      <Sample title="DetailsPanel">
        <E.DetailsPanel title="Issue #128" kind="Task" sections={[
          {id: "properties", label: "Properties", rows: [
            {id: "repo", label: "Repository", value: "design-system", icon: "git-branch"},
            {id: "owner", label: "Reviewer", select: {value: owner(), onChange: owner.set,
              options: [{id: "ada", label: "Ada"}, {id: "lin", label: "Lin"}]}},
          ]},
          {id: "labels", label: "Labels", collapsed: true, rows: [{id: "tags", label: "Area", tags: ["Design", "Mobile"]}]},
        ]} />
      </Sample>
      <Sample title="AccountTable">
        <E.AccountTable labels={{all: "All plans", seats: "seats", empty: "No accounts", health: "Health", revenue: "Monthly", clear: "Clear accounts"}}
          plans={[{id: "pro", label: "Pro"}, {id: "basic", label: "Starter"}]} placeholder="Find account"
          accounts={[
            {id: "a", label: "Studio North", seats: 12, plan: "pro", health: 89, revenue: "$240", detail: "Renewal next month"},
            {id: "b", label: "Paper Co.", seats: 3, plan: "basic", health: 63, revenue: "$30"},
          ]} action={{label: "Inspect account", run: row => account.set(row.label)}} />
        <If when={account()}><Text class="text-sm text-foreground">Inspecting {account()}</Text></If>
      </Sample>
      <Sample title="TaskTable">
        <E.TaskTable title="Latest runs" tasks={[
          {id: "a", label: "Run checks", agent: "Ada", status: "Passed", updated: 1, cost: 0.12},
          {id: "b", label: "Apply edits", agent: "Lin", status: "Running", updated: 2, cost: 0.03},
          {id: "c", label: "Archived run", agent: "Lee", status: "Closed", updated: 0, cost: 0.02, disabled: true},
        ]} selected={selection()} onSelect={selection.set} formatTime={n => "12:0" + n} formatCost={n => "$" + n.toFixed(2)}
          labels={{cost: "Cost", name: "Task", updated: "Updated", all: "Select all", empty: "No tasks", selected: "selected"}}
          actions={[{id: "clear", label: "Clear selection", run: () => selection.set([])}]} />
      </Sample>
      <Sample title="TicketList">
        <E.TicketList labels={{open: "Waiting", done: "Resolved", empty: "No tickets", reply: "Write a reply", send: "Send reply"}}
          tickets={tickets()} onSend={(t, reply) => tickets.set(tickets().map(row => row.id === t.id ? {...row, done: true, reply} : row))} />
      </Sample>
      <Sample title="KanbanBoard">
        <E.KanbanBoard columns={[{id: "todo", label: "To do"}, {id: "active", label: "In progress", limit: 2}, {id: "done", label: "Done"}]}
          cards={cards()} onChange={cards.set} onAdd={(column, label) => cards.set([...cards(), {id: "new-" + cards().length, label, column, owner: "You"}])}
          labels={{search: "Find a card", list: "List", board: "Board", add: "Add card", full: "At capacity", title: "Card title",
            save: "Save card", close: "Close card", move: "Move card", up: "Move up", down: "Move down"}} />
      </Sample>
      <Sample title="InviteToCollaborate">
        <E.InviteToCollaborate title="Share the board" members={invited()} role={role()} onRole={role.set}
          roles={[{id: "Viewer", label: "Viewer"}, {id: "Editor", label: "Editor"}]} suggestions={["ada@example.org", "lin@example.org"]}
          labels={{placeholder: "Example address", add: "Add address", remove: "Remove", duplicate: "Already listed", invalid: "Check the address", send: "Simulate invite"}}
          onSend={(emails, current) => invited.set([...invited(), ...emails.map(id => ({id, label: id, role: current, pending: "Pending"}))])} />
      </Sample>
      <Sample title="Reactions">
        <E.Reactions author="Ada" text="Ready for a final review." time="5 min ago" add="More reactions"
          items={reactions()} onChange={reactions.set} />
      </Sample>
    </View>
  );
}
