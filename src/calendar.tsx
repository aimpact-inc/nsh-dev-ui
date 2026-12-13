import { createAnimatedValue, signal, View, windowSize } from "nsh";
import { Text, Input } from "nsh-design/typography";
import { Icon } from "nsh-design/icons";
import { Actions, Chip, Row, type Action, type Option } from "./parts.tsx";
import { RangeTrack } from "./range.tsx";
import { eventLanes, findSlot, ordered, time, type CalendarEvent, type CalendarSlot } from "./schedule.ts";

export interface EventCalendarProps {
  days: readonly Option[];
  events: readonly CalendarEvent[];
  onOpen: (id: string) => void;
  /** Local workday in minutes. */
  hours: [number, number];
  duration: number;
  suggestLabel: string;
  onSuggest: (slot: CalendarSlot | null) => void;
  views?: { day: string; week: string };
  now?: CalendarSlot;
  details?: (event: CalendarEvent) => readonly Action[];
  onMove?: (id: string, slot: CalendarSlot) => void;
  moveLabels?: { earlier: string; later: string };
  step?: number;
  create?: { label: string; name: string; save: string; cancel: string; onAdd: (label: string, slot: CalendarSlot) => void };
}

export function EventCalendar(p: EventCalendarProps) {
  const day = signal(p.days[0]?.id ?? "");
  const week = signal(true);
  const selected = signal("");
  const slot = signal<CalendarSlot | null>(null);
  const title = signal("");
  const measured = signal(0);
  const current = () => p.days.some(d => d.id === day()) ? day() : p.days[0]?.id ?? "";
  const active = () => p.events.find(e => e.id === selected());
  const minutes = () => Math.max(1, p.hours[1] - p.hours[0]);
  const gridHeight = () => Math.max(160, Math.min(640, minutes() * 0.9));
  const step = () => p.step && p.step > 0 ? Math.round(p.step) || 1 : 15;
  const y = (n: number) => Math.max(0, Math.min(1, (n - p.hours[0]) / minutes())) * gridHeight();
  const columns = () => Math.min(p.days.length, Math.max(1, Math.floor((measured() - 44) / 108)));
  const visibleDays = () => {
    const start = Math.max(0, p.days.findIndex(d => d.id === current()));
    const left = Math.min(Math.max(0, p.days.length - columns()), Math.floor(start / columns()) * columns());
    return p.days.slice(left, left + columns());
  };
  const hours = () => Array.from({length: Math.ceil(minutes() / 60)}, (_, i) => p.hours[0] + i * 60);
  const details = (e: CalendarEvent) => time(e.start) + " – " + time(e.end);
  function open(e: CalendarEvent) {
    if (e.disabled) return;
    slot.set(null);
    selected.set(selected() === e.id ? "" : e.id);
    if (selected()) p.onOpen(e.id);
  }
  function suggest() {
    const next = findSlot(p.days, p.events, p.hours, p.duration);
    selected.set("");
    slot.set(next);
    title.set("");
    if (next) day.set(next.day);
    p.onSuggest(next);
  }
  function move(e: CalendarEvent, byMinutes: number, byDays = 0) {
    if (!p.onMove || e.disabled) return;
    const index = p.days.findIndex(d => d.id === e.day);
    const target = p.days[Math.max(0, Math.min(p.days.length - 1, index + byDays))];
    if (!target || target.disabled || e.end - e.start > minutes()) return;
    const start = Math.min(p.hours[1] - (e.end - e.start), Math.max(p.hours[0], e.start + byMinutes));
    if (target.id !== e.day || start !== e.start) {
      p.onMove(e.id, {day: target.id, start});
      day.set(target.id);
      selected.set(e.id);
      slot.set(null);
    }
  }
  const proposed = () => {
    const candidate = slot();
    if (!candidate || candidate.start < p.hours[0] || candidate.start + p.duration > p.hours[1] || !p.days.some(d => d.id === candidate.day && !d.disabled)) return null;
    return findSlot([{id: candidate.day, label: ""}], p.events, [candidate.start, candidate.start + p.duration], p.duration);
  };
  function add() {
    const candidate = proposed();
    if (!candidate || !p.create || !title().trim()) return;
    p.create.onAdd(title().trim(), candidate);
    slot.set(null);
    title.set("");
  }
  return (
    <View class="gap-3" onLayout={e => measured.set(e.bounds.size.width)}>
      <If when={p.views}>{views =>
        <View class="flex-row gap-2">
          <Chip label={views().day} active={!week()} onPress={() => week.set(false)} />
          <Chip label={views().week} active={week()} onPress={() => week.set(true)} />
        </View>
      }</If>
      <View class="flex-row flex-wrap gap-1">
        <Each of={p.days} key={d => d.id}>
          {d => <Chip label={d().label} quiet disabled={d().disabled} active={d().id === current()}
            onPress={() => { day.set(d().id); selected.set(""); slot.set(null); }} />}
        </Each>
      </View>
      <If when={p.views && week() && p.days.length > 0} else={
        <View class="gap-2">
          <Each of={ordered(p.events, current())} key={e => e.id}>
            {e => <Chip label={e().label} icon={e().icon} detail={details(e())} active={e().id === selected()}
              disabled={e().disabled} onPress={() => open(e())} />}
          </Each>
        </View>
      }>
        <View class="flex-row">
          <View class="w-11 mt-7" style={{height: gridHeight()}}>
            <Each of={hours()}>{hour =>
              <Text class="absolute text-xs tabular-nums text-muted-foreground" style={{top: y(hour())}}>{time(hour())}</Text>
            }</Each>
          </View>
          <Each of={visibleDays()} key={d => d.id}>
            {d => <View class="flex-1">
              <Text class={"h-7 text-center text-xs font-semibold " + (p.now?.day === d().id ? "text-primary" : "text-muted-foreground")}>
                {d().label}
              </Text>
              <View class="border-l border-border" style={{height: gridHeight()}}>
                <Each of={hours()}>{hour =>
                  <View class="absolute left-0 right-0 h-px bg-border" style={{top: y(hour())}} />
                }</Each>
                <If when={p.create && !d().disabled}>
                  <View class="absolute inset-0" onPress={e => {
                    const offset = Math.floor(e.position.y / gridHeight() * minutes() / step()) * step();
                    const next = findSlot([d()], p.events, [p.hours[0] + offset, p.hours[1]], p.duration);
                    title.set("");
                    selected.set("");
                    slot.set(next);
                  }} />
                </If>
                <Each of={eventLanes(p.events, d().id, p.hours)} key={item => item.event.id}>
                  {item => {
                    const event = () => item().event;
                    const drag = {x: createAnimatedValue(0), y: createAnimatedValue(0)};
                    const height = () => Math.max(2, y(event().end) - y(event().start) - 1);
                    return (
                      <View testID={"calendar-" + event().id} accessible role="button"
                        accessibilityState={{disabled: event().disabled, selected: selected() === event().id}}
                        accessibilityLabel={event().label + ", " + d().label + " " + details(event())}
                        class={"absolute overflow-hidden rounded-md border-l-2 border-primary px-1.5 py-1 focus-visible:ring-2 " +
                          (selected() === event().id ? "bg-primary/20" : "bg-primary/10 hover:bg-primary/20")}
                        style={{
                          left: `${100 * item().column / item().cluster.width}%`,
                          width: `${100 / item().cluster.width}%`, height: height(), top: y(event().start),
                          transform: [{translateX: drag.x}, {translateY: drag.y}],
                        }}
                        onPress={() => open(event())}
                        pan={p.onMove && !event().disabled ? drag : undefined}
                        onPanEnd={e => {
                          drag.x.set(0);
                          drag.y.set(0);
                          if (e.cancelled) return;
                          const dy = e.translation.y * minutes() / gridHeight();
                          const dx = e.translation.x * columns() / Math.max(1, measured() - 44);
                          move(event(), Math.round(dy / step()) * step(), Math.round(dx));
                        }}>
                        <Text class="text-xs font-semibold text-foreground line-clamp-1">{event().label}</Text>
                        <If when={height() > 41}>
                          <Text class="text-xs tabular-nums text-muted-foreground line-clamp-1">{item().cluster.width > 1 ? time(event().start) : details(event())}</Text>
                        </If>
                      </View>
                    );
                  }}
                </Each>
                <If when={p.now?.day === d().id && p.now!.start >= p.hours[0] && p.now!.start < p.hours[1]}>
                  <View class="absolute left-0 right-0 h-px bg-destructive" style={{top: y(p.now?.start ?? 0)}} />
                </If>
              </View>
            </View>}
          </Each>
        </View>
      </If>
      <If when={active()}>{event =>
        <View class="gap-2 rounded-xl border border-border p-3">
          <Row title={event().label} icon={event().icon ?? "calendar-days"}
            detail={[p.days.find(d => d.id === event().day)?.label, details(event()), event().detail, event().people?.join(", ")].filter(Boolean).join(" · ")} />
          <If when={p.onMove && p.moveLabels}>
            <View class="flex-row flex-wrap gap-2">
              <Chip label={p.moveLabels!.earlier} icon="arrow-up" disabled={event().start <= p.hours[0]} onPress={() => move(event(), -step())} />
              <Chip label={p.moveLabels!.later} icon="arrow-down" disabled={event().end >= p.hours[1]} onPress={() => move(event(), step())} />
            </View>
          </If>
          <If when={p.details}><Actions actions={p.details?.(event()) ?? []} /></If>
        </View>
      }</If>
      <Chip label={p.suggestLabel} icon="calendar-clock" onPress={suggest} />
      <If when={proposed()}>{next =>
        <View class="gap-2 rounded-xl bg-muted p-3">
          <Row title={(p.days.find(d => d.id === next().day)?.label ?? "") + " · " + time(next().start) + " – " + time(next().start + p.duration)}
            icon="clock" detail={p.create?.label} />
          <If when={p.create}>{form =>
            <View class="gap-2">
              <Input class="h-11 rounded-lg bg-card px-3 text-sm text-foreground"
                value={title()} onChange={e => title.set(e.value)} onSubmit={add}
                placeholder={form().name} accessibilityLabel={form().name} />
              <View class="flex-row flex-wrap gap-2">
                <Chip label={form().cancel} onPress={() => slot.set(null)} />
                <Chip label={form().save} active disabled={!title().trim()} onPress={add} />
              </View>
            </View>
          }</If>
        </View>
      }</If>
    </View>
  );
}

export function MeetingCard(p: {
  title: string; now: number; start: number; end: number; join: Action;
  countdown: (ms: number) => string; inProgress: string; finished: string;
  time?: string; people?: readonly Option[]; max?: number; from?: number; to?: number;
  menu?: { label: string; actions: readonly Action[] };
}) {
  const open = signal(false);
  const limit = () => Math.max(1, Math.min(p.max ?? 5, windowSize().width < 520 ? 2 : 8));
  const ratio = (v: number) => {
    const from = p.from ?? p.start - 1800000;
    return (v - from) / Math.max(1, (p.to ?? p.end + 1800000) - from);
  };
  const status = () => p.now < p.start ? p.countdown(p.start - p.now) : p.now < p.end ? p.inProgress : p.finished;
  return (
    <View class="gap-3">
      <Row title={p.title} detail={p.time} icon="video">
        <View class="flex-row items-center gap-2">
          <Icon name={p.now >= p.end ? "circle-check" : "clock"} class="text-muted-foreground" />
          <Text class="text-sm text-foreground">{status()}</Text>
        </View>
      </Row>
      <RangeTrack start={ratio(p.start)} end={ratio(p.end)} stripedFrom={ratio(p.start)}
        stripedTo={ratio(Math.min(p.end, p.now))} marker={ratio(p.now)} height={28} />
      <View class="flex-row flex-wrap items-center gap-2">
        <Each of={p.people?.slice(0, limit()) ?? []} key={person => person.id}>
          {person => <View accessible accessibilityLabel={person().label}
            class="size-8 items-center justify-center rounded-full bg-muted">
            <Text class="text-xs font-semibold text-foreground">{person().label.split(/\s+/).map(part => part.slice(0, 1)).slice(0, 2).join("")}</Text>
          </View>}
        </Each>
        <If when={(p.people?.length ?? 0) > limit()}>
          <Text class="text-xs text-muted-foreground">+{(p.people?.length ?? 0) - limit()}</Text>
        </If>
        <View class="flex-1" />
        <Chip active label={p.join.label} icon={p.join.icon ?? "video"} disabled={p.join.disabled || p.now >= p.end} onPress={() => p.join.run()} />
        <If when={p.menu}>{menu =>
          <Chip quiet label={menu().label} icon="chevron-down" expanded={open()} onPress={() => open.set(!open())} />
        }</If>
      </View>
      <If when={p.menu && open()}><Actions actions={p.menu?.actions ?? []} /></If>
    </View>
  );
}
