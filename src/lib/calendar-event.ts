interface CalendarEvent {
  title: string;
  start: Date;
  end: Date;
  location: string;
  guestEmail: string;
}

/** UTC timestamps like 20261231T140000Z, which Google Calendar shows in its owner's timezone. */
function stamp(date: Date) {
  return date.toISOString().replace(/[-:]|\.\d{3}/g, "");
}

/** A link that opens Google Calendar with the event filled in, the guest invited and a Meet call attached. */
export function googleCalendarUrl({ title, start, end, location, guestEmail }: CalendarEvent): string {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: title,
    dates: `${stamp(start)}/${stamp(end)}`,
    location,
    add: guestEmail,
    // Not in Google's docs. If it ever stops working, the event still opens, without the call.
    vcon: "meet",
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}
