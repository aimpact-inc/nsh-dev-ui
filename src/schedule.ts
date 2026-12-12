import type { Option } from "./parts.tsx";

export interface CalendarEvent extends Option {
  day: string;
  /** Start inclusive and end exclusive, in minutes of the local day. */
  start: number;
  end: number;
  people?: readonly string[];
}

export interface CalendarSlot {
  day: string;
  start: number;
}

export const time = (m: number) => Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0");
export function ordered(events: readonly CalendarEvent[], day: string) {
  return events.filter(e => e.day === day && Number.isFinite(e.start) && Number.isFinite(e.end) && e.end > e.start)
    .sort((a, b) => a.start - b.start || b.end - a.end);
}

export function findSlot(days: readonly Option[], events: readonly CalendarEvent[],
  hours: readonly [number, number], duration: number): CalendarSlot | null {
  if (!(duration > 0) || !(hours[0] >= 0 && hours[1] <= 1440 && hours[0] < hours[1])) return null;
  for (const day of days) {
    if (day.disabled) continue;
    let start = hours[0];
    for (const busy of ordered(events, day.id)) {
      if (start + duration <= busy.start) break;
      start = Math.max(start, busy.end);
    }
    if (start + duration <= hours[1]) return {day: day.id, start};
  }
  return null;
}

/** Allocate the smallest free column, sharing a column count per overlapping cluster. */
export function eventLanes(events: readonly CalendarEvent[], day: string, [from, to]: readonly [number, number]) {
  const lanes: {event: CalendarEvent; column: number; cluster: {width: number}}[] = [];
  let ends: number[] = [];
  let cluster = {width: 0};
  for (const event of ordered(events, day)) {
    if (event.end <= from || event.start >= to) continue;
    if (ends.every(end => end <= event.start)) {
      ends = [];
      cluster = {width: 0};
    }
    let column = ends.findIndex(end => end <= event.start);
    if (column === -1) column = ends.length;
    ends[column] = event.end;
    cluster.width = ends.length;
    lanes.push({event, column, cluster});
  }
  return lanes;
}
