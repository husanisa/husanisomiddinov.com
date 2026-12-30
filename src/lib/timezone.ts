/** Husan's timezone, the one coffee chat times are converted to. */
export const HOME_TIME_ZONE = { id: "Asia/Tashkent", city: "Tashkent" } as const;

const MINUTE = 60_000;

/** A wall-clock moment: `date` is YYYY-MM-DD, `time` is 24-hour HH:MM. */
export interface LocalDateTime {
  date: string;
  time: string;
  timeZone: string;
}

export function isTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

function offsetMinutes(instant: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  }).formatToParts(instant);
  const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value);
  const wallClock = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"));
  return Math.round((wallClock - instant.getTime()) / MINUTE);
}

/** The instant a wall-clock time stands for, using the timezone's offset on that day. */
export function toInstant({ date, time, timeZone }: LocalDateTime): Date {
  const asUtc = new Date(`${date}T${time}:00Z`).getTime();
  const firstGuess = asUtc - offsetMinutes(new Date(asUtc), timeZone) * MINUTE;
  // The offset can differ between the two instants around a clock change.
  return new Date(asUtc - offsetMinutes(new Date(firstGuess), timeZone) * MINUTE);
}

/** For example "GMT+5" or "GMT-3:30". */
export function formatOffset(instant: Date, timeZone: string): string {
  const offset = offsetMinutes(instant, timeZone);
  const hours = Math.floor(Math.abs(offset) / 60);
  const minutes = Math.abs(offset) % 60;
  return `GMT${offset < 0 ? "-" : "+"}${hours}${minutes ? `:${String(minutes).padStart(2, "0")}` : ""}`;
}

/** For example "Thu, Dec 31, 19:00". */
export function formatInstant(instant: Date, timeZone: string): string {
  return instant.toLocaleString("en-US", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

/** Every timezone the browser knows, west to east, labelled with its offset at `instant`. */
export function listTimeZones(instant: Date, selected: string): { id: string; label: string }[] {
  // Browsers may report a zone under a name that is missing from their own list.
  const ids = new Set([...Intl.supportedValuesOf("timeZone"), HOME_TIME_ZONE.id, selected]);
  return [...ids]
    .map((id) => ({ id, offset: offsetMinutes(instant, id) }))
    .sort((a, b) => a.offset - b.offset || a.id.localeCompare(b.id))
    .map(({ id }) => ({ id, label: `(${formatOffset(instant, id)}) ${id.replaceAll("_", " ")}` }));
}
