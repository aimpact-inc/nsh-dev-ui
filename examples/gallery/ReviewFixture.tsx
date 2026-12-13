import { mount, signal, View } from "nsh";
import { DevText, PermissionGate, Toast, type PermissionDecision } from "dev-ui";

function ReviewFixture() {
  const decision = signal<PermissionDecision | undefined>();
  const shown = signal(true);
  let count = 0;
  return (
    <View class="gap-4 bg-card p-4">
      <PermissionGate title="Repository" description="Read patches" approveLabel="Allow" rejectLabel="Deny"
        scopes={[{id: "read", label: "Read", checked: true}, {id: "edit", label: "Edit", disabled: true, checked: true}]}
        busy={false} onReject={() => {}} failureLabel="Network unavailable"
        onApprove={async result => {
          if (!count++) throw new Error("Offline");
          decision.set(result);
        }}
        result={decision() ? {label: "Allowed " + decision()!.scopes.join(", ")} : undefined} />
      <If when={shown()} else={<DevText>Dismissed</DevText>}>
        <View testID="toast">
          <Toast notice={{id: "toast", label: "Saved", duration: 1200}} dismissLabel="Close" onDismiss={() => shown.set(false)} />
        </View>
      </If>
    </View>
  );
}
mount(ReviewFixture);
