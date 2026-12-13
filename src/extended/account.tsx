import { cleanup, effect, signal, View, type JSX } from "nsh";
import { Text, Input } from "nsh-design/typography";
import { Icon } from "nsh-design/icons";
import { Chip, Row, type Option } from "../parts.tsx";
import { Badge, Buttons, NumberField, OtpField, type ButtonAction } from "./controls.tsx";

export interface SignInLabels {
  email: string; send: string; invalid: string; code: string; verify: string;
  change: string; resend: string; countdown: (seconds: number) => string;
}
export function SignIn(p: {
  title: string; description?: string; labels: SignInLabels;
  step: "email" | "code" | "done"; address: string; onAddress: (value: string) => void;
  onSend: (address: string) => void | Promise<void>; onVerify: (code: string) => void | Promise<void>;
  onBack: () => void; success: string; length?: number; cooldown?: number; error?: string;
}) {
  const code = signal("");
  const busy = signal(false);
  const invalid = signal(false);
  const remaining = signal(0);
  const length = () => p.length ?? 6;
  effect(() => {
    if (p.step !== "code") code.set("");
    if (p.step !== "code" || !remaining()) return;
    const timer = setTimeout(() => remaining.set(Math.max(0, remaining() - 1)), 1000);
    cleanup(() => clearTimeout(timer));
  });
  async function send() {
    if (busy() || (p.step === "code" && remaining())) return;
    const address = p.address.trim();
    invalid.set(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address));
    if (invalid()) return;
    busy.set(true);
    try {
      await p.onSend(address);
      code.set("");
      remaining.set(Math.max(0, Math.ceil(p.cooldown ?? 30)));
    } finally { busy.set(false); }
  }
  async function verify() {
    if (busy() || code().length !== length()) return;
    busy.set(true);
    try { await p.onVerify(code()); }
    finally { code.set(""); busy.set(false); }
  }
  return (
    <View class="gap-3">
      <Row title={p.step === "done" ? p.success : p.title} icon={p.step === "done" ? "circle-check" : "lock-keyhole"}
        detail={p.step === "email" ? p.description : p.address} />
      <If when={p.step === "email"}>
        <Input class="h-11 rounded-lg border border-border px-3 text-sm text-foreground focus:border-primary"
          placeholder={p.labels.email} accessibilityLabel={p.labels.email} disabled={busy()} value={p.address}
          onChange={e => { p.onAddress(e.value); invalid.set(false); }} />
        <If when={invalid()}><Text role="alert" class="text-sm text-destructive">{p.labels.invalid}</Text></If>
        <Buttons actions={[{id: "send", label: p.labels.send, icon: "send", variant: "primary", run: send}]} />
      </If>
      <If when={p.step === "code"}>
        <OtpField label={p.labels.code} length={length()} value={code()} onChange={code.set}
          status={busy() ? "checking" : p.error ? "error" : "idle"} />
        <Buttons actions={[
          {id: "verify", label: p.labels.verify, variant: "primary", icon: "check", disabled: busy() || code().length !== length(), run: verify},
          {id: "resend", label: remaining() ? p.labels.countdown(remaining()) : p.labels.resend,
            disabled: busy() || !!remaining(), run: send},
          {id: "change", label: p.labels.change, variant: "ghost", disabled: busy(), run: p.onBack},
        ]} />
      </If>
      <If when={p.error}><Text role="alert" class="text-sm text-destructive">{p.error}</Text></If>
    </View>
  );
}

export function SocialSignIn(p: {
  title: string; providers: readonly Option[]; onSignIn: (id: string) => void | Promise<void>;
  last?: {id: string; label: string}; account?: {name: string; signOut: ButtonAction}; alternative?: ButtonAction;
}) {
  const provider = signal<string | null>(null);
  async function signIn(id: string) {
    if (provider()) return;
    provider.set(id);
    try { await p.onSignIn(id); } finally { provider.set(null); }
  }
  return (
    <View class="gap-3">
      <Row title={p.title} icon="user-round" />
      <If when={p.account} else={
        <View class="gap-2">
          <Each of={p.providers} key={o => o.id}>{o =>
            <View class="flex-row flex-wrap items-center gap-2">
              <Buttons actions={[{id: o().id, icon: o().icon, label: o().label, variant: "line",
                disabled: !!provider() || o().disabled, run: () => signIn(o().id)}]} />
              <If when={p.last?.id === o().id}><Badge label={p.last!.label} tone="accent" /></If>
            </View>}
          </Each>
          <If when={p.alternative}>{alt => <Buttons actions={[alt()]} />}</If>
        </View>}>
        {account => <Row title={account().name}><Buttons actions={[account().signOut]} /></Row>}
      </If>
    </View>
  );
}

export type BillingPeriod = "month" | "year";
export interface Offer extends Option {
  /** Price in the smallest unit of the currency, per seat per month. */
  price: number; features: readonly string[]; minimum?: number; featured?: string;
}
export interface Quote {
  id: string; period: BillingPeriod; seats: number; subtotal: number; savings: number; total: number;
}
/** A display estimate. The host authorizes the final amount and handles payment details. */
export function quote(offer: Offer, period: BillingPeriod, seats: number, annualDiscount = 0): Quote | null {
  if (!Number.isSafeInteger(offer.price) || offer.price < 0 || !Number.isSafeInteger(seats) ||
      seats < Math.max(1, offer.minimum ?? 1) || !Number.isInteger(annualDiscount) ||
      annualDiscount < 0 || annualDiscount > 100) return null;
  const subtotal = offer.price * seats * (period === "year" ? 12 : 1);
  if (!Number.isSafeInteger(subtotal) || (period === "year" && !Number.isSafeInteger(subtotal * annualDiscount))) return null;
  const savings = period === "year" ? Math.round(subtotal * annualDiscount / 100) : 0;
  return {id: offer.id, period, seats, subtotal, savings, total: subtotal - savings};
}
export interface BillingOptions {
  period: BillingPeriod; seats: number; annualDiscount?: number;
  format: (amount: number) => string; onPeriod: (period: BillingPeriod) => void;
  onSeats?: (seats: number) => void; maxSeats?: number;
  labels: { month: string; year: string; seats: string; unavailable: string };
}
function Billing(p: BillingOptions) {
  return (
    <View class="gap-2">
      <View class="flex-row gap-2">
        <Each of={["month", "year"] as const}>{period =>
          <Chip label={p.labels[period()]} active={p.period === period()} onPress={() => p.onPeriod(period())} />}</Each>
      </View>
      <If when={p.onSeats} else={<Row title={p.labels.seats} detail={String(p.seats)} />}>
        <NumberField label={p.labels.seats} min={1} max={p.maxSeats} value={p.seats}
          onChange={n => { if (n !== null && Number.isSafeInteger(n) && n >= 1) p.onSeats?.(n); }} />
      </If>
    </View>
  );
}
function estimate(p: BillingOptions, offer: Offer) {
  return p.seats > (p.maxSeats ?? Infinity) ? null : quote(offer, p.period, p.seats, p.annualDiscount);
}

export function PricingCards(p: BillingOptions & {
  plans: readonly Offer[]; choose: string; onChoose: (q: Quote) => void;
}) {
  return (
    <View class="gap-3">
      <Billing {...p} />
      <View class="flex-row flex-wrap gap-3">
        <Each of={p.plans} key={o => o.id}>
          {o => {
            const q = () => estimate(p, o());
            return (
              <View class={"min-w-52 flex-1 gap-3 rounded-xl border p-4 " + (o().featured ? "border-primary" : "border-border")}>
                <Row title={o().label} detail={o().detail}>
                  <If when={o().featured}><Badge label={o().featured!} tone="accent" /></If>
                </Row>
                <Text class="text-2xl font-semibold tabular-nums text-foreground">{q() ? p.format(q()!.total) : p.labels.unavailable}</Text>
                <Each of={o().features}>{feature =>
                  <View class="flex-row items-center gap-2">
                    <Icon name="check" class="text-success" /><Text class="flex-1 text-sm text-foreground">{feature()}</Text>
                  </View>}
                </Each>
                <View class="flex-1" />
                <Chip label={p.choose + " " + o().label} active={!!o().featured} disabled={!q() || o().disabled}
                  onPress={() => { const next = q(); if (next) p.onChoose(next); }} />
              </View>
            );
          }}
        </Each>
      </View>
    </View>
  );
}

export function PaymentForm(p: BillingOptions & {
  plan: Offer; method: JSX.Element; ready: boolean; due: string; discount: string;
  pay: string; paid?: string; processing: string; onPay: (q: Quote) => void | Promise<void>;
}) {
  const pending = signal(false);
  const q = () => estimate(p, p.plan);
  async function submit() {
    const request = q();
    if (pending() || p.paid || !p.ready || !request || p.plan.disabled) return;
    pending.set(true);
    try { await p.onPay(request); } finally { pending.set(false); }
  }
  return (
    <View class="gap-3">
      <Row title={p.plan.label} detail={p.plan.detail} icon="credit-card" />
      <If when={!p.paid}>
        <If when={!pending()}><Billing {...p} /></If>
        <View style={{pointerEvents: pending() ? "none" : "auto"}}>{p.method}</View>
      </If>
      <If when={q()?.savings}><Row title={p.discount} detail={p.format(q()!.savings)} /></If>
      <Row title={p.due}>
        <Text class="text-xl font-semibold tabular-nums text-foreground">{q() ? p.format(q()!.total) : p.labels.unavailable}</Text>
      </Row>
      <Buttons actions={[{id: "pay", label: p.pay, busy: pending() ? p.processing : undefined, done: p.paid,
        variant: "primary", icon: "lock-keyhole", disabled: !p.ready || !!p.paid || !q() || p.plan.disabled, run: submit}]} />
    </View>
  );
}
