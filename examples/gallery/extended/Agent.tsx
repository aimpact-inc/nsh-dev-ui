import { signal, View } from "nsh";
import { CodeBlock, DevText as Text } from "dev-ui";
import * as E from "dev-ui/extended";
import { Sample } from "../Sample.tsx";

const status = {state: "completed", label: "Done"} as const;
const defaults: E.AgentPreferences = {autonomy: "ask", toggles: {steps: true}, cap: "5", instructions: ""};

function Sessions() {
  const tab = signal("board");
  const panel = signal(true);
  const chats = signal<E.ConversationTab[]>([
    {id: "board", label: "Board chat", blocks: [
      {id: "a", kind: "user", text: "Which labels changed?"},
      {id: "b", kind: "group", label: "Read two files", children: <CodeBlock code="board.tsx\nicons.tsx" />},
      {id: "c", kind: "answer", markdown: "The new **Workflow** and **Whiteboard** tabs have labels."},
    ], followUps: [{id: "summary", label: "Summarize changes"}]},
    {id: "code", label: "Code chat", unread: true, blocks: [{id: "c", kind: "answer", markdown: "Ready for a review."}]},
  ]);
  let sequence = 0;
  return (
    <E.AgentHarness tabs={chats()} value={tab()} labels={{conversations: "Conversations", placeholder: "New message", send: "Send message",
      stop: "Stop response", empty: "Choose a chat"}} onSelect={id => {
      tab.set(id); chats.set(chats().map(c => c.id === id ? {...c, unread: false} : c));
    }} onSend={(id, text) => chats.set(chats().map(c => c.id === id ? {...c, running: true,
      blocks: [...c.blocks, {id: String(++sequence), kind: "user", text}]} : c))}
      onStop={id => chats.set(chats().map(c => c.id === id ? {...c, running: false,
        blocks: [...c.blocks, {id: String(++sequence), kind: "status", status: {state: "paused", label: "Response stopped"}}]} : c))}
      panel={panel() && tab() === "board" ? {title: "Review context", close: "Close context", onClose: () => panel.set(false),
        content: <Text class="text-sm text-muted-foreground">2 files in this revision</Text>} : undefined} />
  );
}

export function AgentSamples() {
  const messages = signal<E.SteerMessage[]>([{id: "a", label: "Running the gallery tests", icon: "flask-conical"}]);
  const prefs = signal(defaults);
  const saved = signal("");
  const fixed = signal(false);
  const reviewer = signal("ada");
  const message = signal("");
  const sent = signal("");
  const paused = signal(false);
  const takeover = signal(false);
  const voice = signal<E.VoiceState>("idle");
  const muted = signal(false);
  const version = signal(1);
  return (
    <View class="gap-4">
      <Sample title="ToolCall">
        <E.ToolCall message="Checking the current revision." calls={[
          {id: "list", server: "Local workspace", name: "list", input: "src", output: "activity.tsx, board.tsx", status, duration: "12 ms"},
          {id: "check", server: "NSH", name: "check", input: "gallery", output: "Typecheck passed", status, duration: "420 ms"},
        ]} reply="Ready for review." />
      </Sample>
      <Sample title="Steering">
        <E.Steering title="Review run" steps={[{id: "a", title: "Read changes", status}]}
          messages={messages()} placeholder="Add direction" sendLabel="Send direction"
          onSend={label => messages.set([...messages(), {id: String(messages().length), label, fromYou: true}])} />
      </Sample>
      <Sample title="AgentSettings">
        <E.AgentSettings levels={[{id: "ask", label: "Ask first"}, {id: "plan", label: "Plan only"}]}
          caps={[{id: "5", label: "$5"}, {id: "10", label: "$10"}]} toggles={[{id: "steps", label: "Show steps"}]}
          value={prefs()} onChange={prefs.set} capLabel="Run budget" instructionsLabel="Instructions"
          save={{id: "save", label: "Save preferences", variant: "primary", run: () => saved.set("Saved " + prefs().autonomy + " · $" + prefs().cap)}}
          reset={{id: "reset", label: "Defaults", run: () => { saved.set(""); prefs.set(defaults); }}} />
        <If when={saved()}><Text class="text-sm text-muted-foreground">{saved()}</Text></If>
      </Sample>
      <Sample title="EvalResults">
        <E.EvalResults title="Review quality" cases={[
          {id: "a", label: "Detect changes", status: "passed", time: "1.2 s"},
          {id: "b", label: "Title length", status: fixed() ? "passed" : "failed", time: "0.2 s", source: "preview.ts",
            expected: "Under 72 characters", got: fixed() ? "50 characters" : "80 characters",
            fix: fixed() ? undefined : {id: "fix", label: "Shorten title", run: () => fixed.set(true)}},
        ]} run={{id: "run", label: "Rerun sample", icon: "play", run: () => fixed.set(false)}}
          labels={{all: "All cases", passed: "Passed", failed: "Failed", skipped: "Skipped",
            actual: "Actual", expected: "Expected", empty: "No cases in this filter"}} />
      </Sample>
      <Sample title="HumanHandoff">
        <E.HumanHandoff title="Request review" reason="A reviewer must approve the change." summary="Check component labels."
          facts={[{label: "View", value: "Task map"}]} remaining="4 min" people={[
            {id: "ada", label: "Ada", detail: "Product"}, {id: "lin", label: "Lin", detail: "Design"},
          ]} assignee={reviewer()} onAssign={id => { reviewer.set(id); sent.set(""); }} messageLabel="Reviewer note"
          message={message()} onChange={message.set} status={sent() ? {state: "waiting", label: sent()} : undefined}
          actions={[{id: "handoff", label: "Simulate handoff", icon: "hand",
            run: () => sent.set("Waiting for " + (reviewer() === "ada" ? "Ada" : "Lin"))}]} />
      </Sample>
      <Sample title="BrowserSession">
        <E.BrowserSession title="Preview session" location="Local preview" status={{state: takeover() || paused() ? "paused" : "working",
          label: takeover() ? "Manual control" : paused() ? "Session paused" : "Reviewing"}}
          labels={{pause: "Pause session", resume: "Resume session", take: "Take control", giveBack: "Return control"}}
          paused={paused()} onPause={paused.set} takeover={takeover()} onTakeover={takeover.set} cursor={{x: 86, y: 44, label: "Ada"}}
          preview={<View class="h-28 gap-2 bg-muted p-4">
            <Text class="text-base font-semibold text-foreground">Release notes</Text>
            <View class="h-2 rounded-full bg-border" /><View class="h-2 w-3/4 rounded-full bg-border" />
          </View>} steps={[{id: "page", title: "Opened preview", status}]} />
      </Sample>
      <Sample title="VoiceOrb">
        <E.VoiceOrb state={voice()} level={0.6} muted={muted()} onMute={muted.set}
          caption={voice() === "ended" ? "Session ended" : muted() ? "Muted" : voice() === "idle" ? "Voice preview" : "Listening"}
          detail="Local simulation. The microphone stays off." onStart={() => { muted.set(false); voice.set("listening"); }}
          onEnd={() => voice.set("ended")} labels={{start: "Start preview", end: "End preview", mute: "Mute", unmute: "Unmute", restart: "Restart"}} />
      </Sample>
      <Sample title="ArtifactCard">
        <E.ArtifactCard name="review.md" kind="Markdown" status={status} index={version()} onChange={version.set}
          labels={{previous: "Previous version", next: "Next version"}} versions={[
            {id: "v1", label: "Initial draft", content: <CodeBlock code="# Review" />},
            {id: "v2", label: "Final draft", summary: "Added a test summary", content: <CodeBlock code="# Review\nAll checks passed." />},
          ]} />
      </Sample>
      <Sample title="AgentHarness"><Sessions /></Sample>
    </View>
  );
}
