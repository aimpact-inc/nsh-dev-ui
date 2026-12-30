import { signal, View } from "nsh";
import { CodeBlock, DevText as Text } from "dev-ui";
import * as E from "dev-ui/extended";
import { Sample } from "../Sample.tsx";
import { lang, t } from "../language.ts";

const status = {state: "completed", label: t("Done")} as const;
const defaults: E.AgentPreferences = {autonomy: "ask", toggles: {steps: true}, cap: "5", instructions: ""};

function Sessions() {
  const tab = signal("board");
  const panel = signal(true);
  const chats = signal<E.ConversationTab[]>([
    {id: "board", label: t("Board chat"), blocks: [
      {id: "a", kind: "user", text: t("Which labels changed?")},
      {id: "b", kind: "group", label: t("Read two files"), children: <CodeBlock code="board.tsx\nicons.tsx" />},
      {id: "c", kind: "answer", markdown: t("The new **Workflow** and **Whiteboard** tabs have labels.")},
    ], followUps: [{id: "summary", label: t("Summarize changes")}]},
    {id: "code", label: t("Code chat"), unread: true, blocks: [{id: "c", kind: "answer", markdown: t("Ready for a review.")}]},
  ]);
  let sequence = 0;
  return (
    <E.AgentHarness tabs={chats()} value={tab()} labels={{conversations: t("Conversations"), placeholder: t("New message"), send: t("Send message"),
      stop: t("Stop response"), empty: t("Choose a chat")}} onSelect={id => {
      tab.set(id); chats.set(chats().map(c => c.id === id ? {...c, unread: false} : c));
    }} onSend={(id, text) => chats.set(chats().map(c => c.id === id ? {...c, running: true,
      blocks: [...c.blocks, {id: String(++sequence), kind: "user", text}]} : c))}
      onStop={id => chats.set(chats().map(c => c.id === id ? {...c, running: false,
        blocks: [...c.blocks, {id: String(++sequence), kind: "status", status: {state: "paused", label: t("Response stopped")}}]} : c))}
      panel={panel() && tab() === "board" ? {title: t("Review context"), close: t("Close context"), onClose: () => panel.set(false),
        content: <Text class="text-sm text-muted-foreground">{t("2 files in this revision")}</Text>} : undefined} />
  );
}

export function AgentSamples() {
  const messages = signal<E.SteerMessage[]>([{id: "a", label: t("Running the gallery tests"), icon: "flask-conical"}]);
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
        <E.ToolCall message={t("Checking the current revision.")} calls={[
          {id: "list", server: t("Local workspace"), name: "list", input: "src", output: "activity.tsx, board.tsx", status, duration: "12 ms"},
          {id: "check", server: "NSH", name: "check", input: "gallery", output: "Typecheck passed", status, duration: "420 ms"},
        ]} reply={t("Ready for review.")} />
      </Sample>
      <Sample title="Steering">
        <E.Steering title={t("Review run")} steps={[{id: "a", title: t("Read changes"), status}]}
          messages={messages()} placeholder={t("Add direction")} sendLabel={t("Send direction")}
          onSend={label => messages.set([...messages(), {id: String(messages().length), label, fromYou: true}])} />
      </Sample>
      <Sample title="AgentSettings">
        <E.AgentSettings levels={[{id: "ask", label: t("Ask first")}, {id: "plan", label: t("Plan only")}]}
          caps={[{id: "5", label: "$5"}, {id: "10", label: "$10"}]} toggles={[{id: "steps", label: t("Show steps")}]}
          value={prefs()} onChange={prefs.set} capLabel={t("Run budget")} instructionsLabel={t("Instructions")}
          save={{id: "save", label: t("Save preferences"), variant: "primary", run: () => saved.set(lang === "zh"
            ? "已保存 " + (prefs().autonomy === "ask" ? t("Ask first") : t("Plan only")) + " · $" + prefs().cap
            : "Saved " + prefs().autonomy + " · $" + prefs().cap)}}
          reset={{id: "reset", label: t("Defaults"), run: () => { saved.set(""); prefs.set(defaults); }}} />
        <If when={saved()}><Text class="text-sm text-muted-foreground">{saved()}</Text></If>
      </Sample>
      <Sample title="EvalResults">
        <E.EvalResults title={t("Review quality")} cases={[
          {id: "a", label: t("Detect changes"), status: "passed", time: "1.2 s"},
          {id: "b", label: t("Title length"), status: fixed() ? "passed" : "failed", time: "0.2 s", source: "preview.ts",
            expected: t("Under 72 characters"), got: fixed() ? t("50 characters") : t("80 characters"),
            fix: fixed() ? undefined : {id: "fix", label: t("Shorten title"), run: () => fixed.set(true)}},
        ]} run={{id: "run", label: t("Rerun sample"), icon: "play", run: () => fixed.set(false)}}
          labels={{all: t("All cases"), passed: t("Passed"), failed: t("Failed"), skipped: t("Skipped"),
            actual: t("Actual"), expected: t("Expected"), empty: t("No cases in this filter")}} />
      </Sample>
      <Sample title="HumanHandoff">
        <E.HumanHandoff title={t("Request review")} reason={t("A reviewer must approve the change.")} summary={t("Check component labels.")}
          facts={[{label: t("View"), value: t("Task map")}]} remaining={t("4 min")} people={[
            {id: "ada", label: "Ada", detail: t("Product")}, {id: "lin", label: "Lin", detail: t("Design")},
          ]} assignee={reviewer()} onAssign={id => { reviewer.set(id); sent.set(""); }} messageLabel={t("Reviewer note")}
          message={message()} onChange={message.set} status={sent() ? {state: "waiting", label: sent()} : undefined}
          actions={[{id: "handoff", label: t("Simulate handoff"), icon: "hand",
            run: () => sent.set((lang === "zh" ? "等待 " : "Waiting for ") + (reviewer() === "ada" ? "Ada" : "Lin"))}]} />
      </Sample>
      <Sample title="BrowserSession">
        <E.BrowserSession title={t("Preview session")} location={t("Local preview")} status={{state: takeover() || paused() ? "paused" : "working",
          label: takeover() ? t("Manual control") : paused() ? t("Session paused") : t("Reviewing")}}
          labels={{pause: t("Pause session"), resume: t("Resume session"), take: t("Take control"), giveBack: t("Return control")}}
          paused={paused()} onPause={paused.set} takeover={takeover()} onTakeover={takeover.set} cursor={{x: 86, y: 44, label: "Ada"}}
          preview={<View class="h-28 gap-2 bg-muted p-4">
            <Text class="text-base font-semibold text-foreground">{t("Release notes")}</Text>
            <View class="h-2 rounded-full bg-border" /><View class="h-2 w-3/4 rounded-full bg-border" />
          </View>} steps={[{id: "page", title: t("Opened preview"), status}]} />
      </Sample>
      <Sample title="VoiceOrb">
        <E.VoiceOrb state={voice()} level={0.6} muted={muted()} onMute={muted.set}
          caption={voice() === "ended" ? t("Session ended") : muted() ? t("Muted") : voice() === "idle" ? t("Voice preview") : t("Listening")}
          detail={t("Local simulation. The microphone stays off.")} onStart={() => { muted.set(false); voice.set("listening"); }}
          onEnd={() => voice.set("ended")} labels={{start: t("Start preview"), end: t("End preview"), mute: t("Mute"), unmute: t("Unmute"), restart: t("Restart")}} />
      </Sample>
      <Sample title="ArtifactCard">
        <E.ArtifactCard name="review.md" kind="Markdown" status={status} index={version()} onChange={version.set}
          labels={{previous: t("Previous version"), next: t("Next version")}} versions={[
            {id: "v1", label: t("Initial draft"), content: <CodeBlock code="# Review" />},
            {id: "v2", label: t("Final draft"), summary: t("Added a test summary"), content: <CodeBlock code="# Review\nAll checks passed." />},
          ]} />
      </Sample>
      <Sample title="AgentHarness"><Sessions /></Sample>
    </View>
  );
}
