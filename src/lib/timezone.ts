/** Husan's timezone, the one coffee chat times are converted to. */
export const HOME_TIME_ZONE = { id: "Asia/Tashkent", city: "Tashkent" } as const;

const MINUTE = 60_000;
const WHOLE_HOURS = Array.from({ length: 27 }, (_, i) => i - 12);
const PARTIAL_HOURS = [-9.5, -3.5, -2.5, 3.5, 4.5, 5.5, 5.75, 6.5, 8.75, 9.5, 10.5, 12.75, 13.75];

/** Every GMT offset in use, in minutes, west to east. */
export const GMT_OFFSETS = [...WHOLE_HOURS, ...PARTIAL_HOURS].sort((a, b) => a - b).map((hours) => hours * 60);

/** A wall-clock moment: `date` is YYYY-MM-DD, `time` is 24-hour HH:MM, `gmtOffset` is in minutes. */
export interface LocalDateTime {
  date: string;
  time: string;
  gmtOffset: number;
}

export function toInstant({ date, time, gmtOffset }: LocalDateTime): Date {
  return new Date(new Date(`${date}T${time}:00Z`).getTime() - gmtOffset * MINUTE);
}

/** For example "GMT+5" or "GMT-3:30". */
export function formatOffset(gmtOffset: number): string {
  const hours = Math.floor(Math.abs(gmtOffset) / 60);
  const minutes = Math.abs(gmtOffset) % 60;
  return `GMT${gmtOffset < 0 ? "-" : "+"}${hours}${minutes ? `:${String(minutes).padStart(2, "0")}` : ""}`;
}

function formatInstant(instant: Date, timeZone: string): string {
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

/** The time as the visitor entered it, for example "Thu, Dec 31, 19:00". */
export function formatLocalTime({ date, time }: LocalDateTime): string {
  return formatInstant(new Date(`${date}T${time}:00Z`), "UTC");
}

/** The same moment in Husan's timezone, in the same format. */
export function formatHomeTime(local: LocalDateTime): string {
  return formatInstant(toInstant(local), HOME_TIME_ZONE.id);
}
