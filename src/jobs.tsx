import { signal, View } from "nsh";
import { Switch } from "nsh/base";
import { Text, Input } from "./typography.tsx";
import { StatusPill, type Status } from "./activity.tsx";
import { Actions, Chip, Row, type Action, type Option } from "./parts.tsx";

export interface Job extends Option {
  enabled: boolean;
  schedule: string;
  next?: string;
  result?: Status;
  runNow?: Action;
  actions?: readonly Action[];
}

export interface ScheduleForm {
  label: string; placeholder: string; save: string; cancel: string;
  days: readonly Option[];
  presets?: readonly (Option & { days: readonly string[] })[];
  preview?: (days: readonly string[]) => string;
  onCreate: (task: string, days: string[]) => void;
}

function CreateSchedule(p: { form: ScheduleForm }) {
  const open = signal(false);
  const task = signal("");
  const days = signal<readonly string[]>([]);
  const selection = () => p.form.days.filter(d => !d.disabled && days().includes(d.id)).map(d => d.id);
  const valid = () => !!task().trim() && selection().length > 0;
  function close() {
    task.set("");
    days.set([]);
    open.set(false);
  }
  function save() {
    if (!valid()) return;
    p.form.onCreate(task().trim(), selection());
    close();
  }
  return (
    <If when={open()} else={<Chip label={p.form.label} icon="plus" onPress={() => open.set(true)} />}>
      <View class="gap-3 rounded-xl border border-border p-3">
        <Input class="h-11 rounded-lg bg-muted px-3 text-sm text-foreground" value={task()}
          placeholder={p.form.placeholder} accessibilityLabel={p.form.placeholder}
          onChange={e => task.set(e.value)} onSubmit={save} />
        <View class="flex-row flex-wrap gap-2">
          <Each of={p.form.presets ?? []} key={d => d.id}>
            {d => <Chip label={d().label} disabled={d().disabled} icon="calendar-days" onPress={() => days.set(d().days)} />}
          </Each>
        </View>
        <View class="flex-row flex-wrap gap-1">
          <Each of={p.form.days} key={d => d.id}>
            {d => <Chip label={d().label} active={days().includes(d().id)} disabled={d().disabled} onPress={() => {
              days.set(days().includes(d().id) ? days().filter(id => id !== d().id) : [...days(), d().id]);
            }} />}
          </Each>
        </View>
        <If when={selection().length && p.form.preview}>
          <Text class="text-sm text-muted-foreground">{p.form.preview?.(selection())}</Text>
        </If>
        <View class="flex-row flex-wrap justify-end gap-2">
          <Chip label={p.form.cancel} onPress={close} />
          <Chip active label={p.form.save} disabled={!valid()} onPress={save} />
        </View>
      </View>
    </If>
  );
}

export function RecurringJobs(p: {
  jobs: readonly Job[]; pausedLabel?: string; create?: ScheduleForm;
  onToggle: (id: string, enabled: boolean) => void;
}) {
  return (
    <View class="gap-4">
      <Each of={p.jobs} key={j => j.id}>
        {j =>
          <View class="gap-2">
            <Row title={j().label} icon={j().icon ?? "calendar-clock"}
              detail={[j().schedule, j().enabled ? j().next : p.pausedLabel, j().detail].filter(Boolean).join(" · ")}>
              <Switch accessibilityLabel={j().label} checked={j().enabled} disabled={j().disabled}
                trackClass={j().enabled ? "h-6 w-11 rounded-full bg-primary p-1" : "h-6 w-11 rounded-full bg-muted-foreground p-1"}
                thumbClass="size-4 rounded-full bg-white" onChange={e => p.onToggle(j().id, e.checked)} />
            </Row>
            <View class="flex-row flex-wrap items-center gap-2">
              <If when={j().result}>{s => <StatusPill state={s().state} label={s().label} meta={s().meta} />}</If>
              <If when={j().runNow}>{a =>
                <Chip label={a().label} icon={a().icon ?? "play"}
                  disabled={a().disabled || j().disabled || j().result?.state === "working"} onPress={() => a().run()} />
              }</If>
              <If when={j().actions}>{actions => <Actions actions={actions()} />}</If>
            </View>
          </View>
        }
      </Each>
      <If when={p.create}>{form => <CreateSchedule form={form()} />}</If>
    </View>
  );
}
