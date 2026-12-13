import { mount, signal, View } from "nsh";
import { FeedbackSheet, DevText, LiveAnswer } from "dev-ui";

function ConversationFixture() {
  const open = signal(true);
  const status = signal("");
  let attempt = 0;
  return (
    <View class="flex-1 gap-4 bg-card p-4">
      <DevText class="text-foreground">{status()}</DevText>
      <LiveAnswer markdown="One answer [1]." streaming={false}
        references={{label: "Sources", sources: [{id: "a", label: "Guide", quote: "An exact quote"}]}}
        controls={{copy: {label: "Copy", copied: "Copied", failed: "Failed", write: status.set}}} />
      <FeedbackSheet title="Rate answer" open={open()} onClose={() => open.set(false)}
        placeholder="Details" submitLabel="Submit" errorLabel="Retry feedback"
        choices={[{id: "long", label: "Too long"}, {id: "incorrect", label: "Incorrect"}]}
        onSubmit={async (reasons, text) => {
          if (!attempt++) throw new Error("Offline");
          status.set(reasons.join(", ") + " / " + text);
        }} />
    </View>
  );
}
mount(ConversationFixture);
