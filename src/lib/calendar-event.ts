export interface CalendarEvent {
  title: string;
  start: Date;
  end: Date;
  location: string;
  guest: { name: string; email: string };
}

/** UTC timestamps like 20261231T140000Z, which calendars show in their owner's timezone. */
function stamp(date: Date) {
  return date.toISOString().replace(/[-:]|\.\d{3}/g, "");
}

function escapeText(value: string) {
  return value.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
}

/** Quoted parameter values cannot contain quotes or line breaks. */
function quoteParam(value: string) {
  return `"${value.replace(/["\r\n]/g, "")}"`;
}

/** The iCalendar format caps lines at 75 bytes; longer ones continue after a line break and a space. */
function foldLine(line: string) {
  const encoder = new TextEncoder();
  let folded = "";
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > 75) {
      folded += "\r\n ";
      bytes = 1;
    }
    folded += char;
    bytes += size;
  }
  return folded;
}

/** An .ics invitation from the guest to `invitee`, which mail apps show with accept and decline buttons. */
export function buildInvite({ title, start, end, location, guest }: CalendarEvent, invitee: string): string {
  const guestName = quoteParam(guest.name);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//husanisomiddinov.com//Coffee chat//EN",
    "METHOD:REQUEST",
    "BEGIN:VEVENT",
    `UID:${crypto.randomUUID()}@husanisomiddinov.com`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${escapeText(title)}`,
    `LOCATION:${escapeText(location)}`,
    `ORGANIZER;CN=${guestName}:mailto:${guest.email}`,
    `ATTENDEE;CN=${guestName};PARTSTAT=ACCEPTED:mailto:${guest.email}`,
    `ATTENDEE;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${invitee}`,
    "SEQUENCE:0",
    "STATUS:CONFIRMED",
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .map((line) => `${foldLine(line)}\r\n`)
    .join("");
}

/** A link that opens Google Calendar with the event filled in, the guest invited and a Meet call attached. */
export function googleCalendarUrl({ title, start, end, location, guest }: CalendarEvent): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${stamp(start)}/${stamp(end)}`,
    location,
    add: guest.email,
    // Not in Google's docs. If it ever stops working, the event still opens, without the call.
    vcon: "meet",
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}
