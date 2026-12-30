import { signal, View } from "nsh";
import { DevText as Text } from "dev-ui";
import * as E from "dev-ui/extended";
import { Chip } from "../../../src/parts.tsx";
import { Sample } from "../Sample.tsx";
import { lang, t } from "../language.ts";

const plans: E.Offer[] = [
  {id: "solo", label: lang === "zh" ? "个人版" : "Solo", price: 500, features: [t("Private notes"), t("Run history")]},
  {id: "team", label: lang === "zh" ? "团队版" : t("Team"), price: 1000, minimum: 2, features: [t("Shared boards"), t("Team reviews")], featured: t("Popular")},
];
const labels = {month: t("Monthly"), year: t("Yearly"), seats: t("Seats"), unavailable: t("Unavailable")};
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
        <E.SignIn title={t("Local sign-in demo")} description={t("Use ada@example.org and the sample digits 123456.")}
          labels={{email: t("Example email"), send: t("Show code entry"), invalid: t("Check your address"), code: t("Sample code 123456"),
            verify: t("Verify example"), change: t("Edit email"), resend: t("Resend"), countdown: n => lang === "zh" ? n + " 秒后可重新发送" : "Resend in " + n + "s"}}
          step={step()} address={address()} onAddress={address.set} onSend={() => step.set("code")}
          onVerify={code => { if (code === "123456") { error.set(""); step.set("done"); } else error.set(t("Try the sample digits")); }}
          onBack={() => { error.set(""); step.set("email"); }} success={t("Demo complete")} error={error()} />
      </Sample>
      <Sample title="SocialSignIn">
        <E.SocialSignIn title={t("Choose a sample provider")} providers={[
          {id: "team", label: t("Continue with Team"), icon: "users-round"},
          {id: "work", label: t("Continue with Workspace"), icon: "panels-top-left"},
        ]} last={{id: "work", label: t("Last used")}} onSignIn={id => connected.set(id)}
          account={connected() ? {name: t("Demo account"), signOut: {id: "logout", label: t("Disconnect"), run: () => connected.set("")}} : undefined} />
      </Sample>
      <Sample title="PricingCards">
        <E.PricingCards plans={plans} period={period()} seats={seats()} onPeriod={changeTerm} onSeats={changeSeats}
          labels={labels} annualDiscount={20} format={format} choose={t("Choose")}
          onChoose={q => { plan.set(plans.find(item => item.id === q.id)!); paid.set(false); }} />
        <Text class="text-sm text-muted-foreground">{lang === "zh" ? "已选择" : "Selected "}{plan().label}</Text>
      </Sample>
      <Sample title="PaymentForm">
        <E.PaymentForm plan={plan()} seats={seats()} period={period()} onPeriod={changeTerm} annualDiscount={20}
          ready={ready()} labels={labels} format={format} discount={t("Annual savings")} due={t("Estimated total")}
          method={<Chip label={t("Use sample payment method")} active={ready()} icon="credit-card" onPress={() => ready.set(!ready())} />}
          pay={t("Simulate payment")} processing={t("Processing")} paid={paid() ? t("Simulation complete") : undefined}
          onPay={() => paid.set(true)} />
      </Sample>
    </View>
  );
}
