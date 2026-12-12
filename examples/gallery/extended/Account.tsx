import { signal, View } from "nsh";
import { DevText as Text } from "dev-ui";
import * as E from "dev-ui/extended";
import { Chip } from "../../../src/parts.tsx";
import { Sample } from "../Sample.tsx";

const plans: E.Offer[] = [
  {id: "solo", label: "Solo", price: 500, features: ["Private notes", "Run history"]},
  {id: "team", label: "Team", price: 1000, minimum: 2, features: ["Shared boards", "Team reviews"], featured: "Popular"},
];
const labels = {month: "Monthly", year: "Yearly", seats: "Seats", unavailable: "Unavailable"};
const format = (n: number) => "$" + (n / 100).toFixed(2);

export function AccountSamples() {
  const step = signal<"email" | "code" | "done">("email");
  const address = signal("");
  const error = signal("");
  const connected = signal("");
  const plan = signal(plans[0]!);
  const period = signal<E.BillingPeriod>("month");
  const seats = signal(2);
  const ready = signal(false);
  const paid = signal(false);
  function changeTerm(term: E.BillingPeriod) {
    paid.set(false); period.set(term);
  }
  function changeSeats(value: number) {
    paid.set(false); seats.set(value);
  }
  return (
    <View class="gap-4">
      <Sample title="SignIn">
        <E.SignIn title="Local sign-in demo" description="Use ada@example.org and the sample digits 123456."
          labels={{email: "Example email", send: "Show code entry", invalid: "Check your address", code: "Sample code 123456",
            verify: "Verify example", change: "Edit email", resend: "Resend", countdown: n => "Resend in " + n + "s"}}
          step={step()} address={address()} onAddress={address.set} onSend={() => step.set("code")}
          onVerify={code => { if (code === "123456") { error.set(""); step.set("done"); } else error.set("Try the sample digits"); }}
          onBack={() => { error.set(""); step.set("email"); }} success="Demo complete" error={error()} />
      </Sample>
      <Sample title="SocialSignIn">
        <E.SocialSignIn title="Choose a sample provider" providers={[
          {id: "team", label: "Continue with Team", icon: "users-round"},
          {id: "work", label: "Continue with Workspace", icon: "panels-top-left"},
        ]} last={{id: "work", label: "Last used"}} onSignIn={id => connected.set(id)}
          account={connected() ? {name: "Demo account", signOut: {id: "logout", label: "Disconnect", run: () => connected.set("")}} : undefined} />
      </Sample>
      <Sample title="PricingCards">
        <E.PricingCards plans={plans} period={period()} seats={seats()} onPeriod={changeTerm} onSeats={changeSeats}
          labels={labels} annualDiscount={20} format={format} choose="Choose"
          onChoose={q => { plan.set(plans.find(item => item.id === q.id)!); paid.set(false); }} />
        <Text class="text-sm text-muted-foreground">Selected {plan().label}</Text>
      </Sample>
      <Sample title="PaymentForm">
        <E.PaymentForm plan={plan()} seats={seats()} period={period()} onPeriod={changeTerm} annualDiscount={20}
          ready={ready()} labels={labels} format={format} discount="Annual savings" due="Estimated total"
          method={<Chip label="Use sample payment method" active={ready()} icon="credit-card" onPress={() => ready.set(!ready())} />}
          pay="Simulate payment" processing="Processing" paid={paid() ? "Simulation complete" : undefined}
          onPay={() => paid.set(true)} />
      </Sample>
    </View>
  );
}
