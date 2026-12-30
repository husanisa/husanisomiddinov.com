import { NextResponse } from "next/server";
import { EMAIL_PATTERN } from "@/lib/validation";
import { GMT_OFFSETS, HOME_TIME_ZONE, formatHomeTime, formatLocalTime, formatOffset, toInstant } from "@/lib/timezone";

const FIELDS = ["name", "email", "date", "time", "place"] as const;

type Fields = Record<(typeof FIELDS)[number], string> & { gmtOffset: number };

const MAX_LENGTH = 200;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const CHAT_LENGTH_MS = 60 * 60 * 1000;

function parseFields(body: unknown): Fields | null {
  if (typeof body !== "object" || body === null) return null;
  const fields = {} as Fields;
  for (const key of FIELDS) {
    const value = (body as Record<string, unknown>)[key];
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > MAX_LENGTH) return null;
    fields[key] = trimmed;
  }
  const { gmtOffset } = body as Record<string, unknown>;
  if (typeof gmtOffset !== "number" || !GMT_OFFSETS.includes(gmtOffset)) return null;
  fields.gmtOffset = gmtOffset;
  const validDate = DATE_PATTERN.test(fields.date) && !Number.isNaN(new Date(fields.date).getTime());
  const valid = validDate && TIME_PATTERN.test(fields.time) && EMAIL_PATTERN.test(fields.email);
  return valid ? fields : null;
}

function calendarUrl(f: Fields) {
  const start = toInstant(f);
  // UTC timestamps like 20261231T140000Z, which Calendar shows in its owner's timezone.
  const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const end = new Date(start.getTime() + CHAT_LENGTH_MS);

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: `Coffee chat with ${f.name}`,
    dates: `${stamp(start)}/${stamp(end)}`,
    location: f.place,
    add: f.email,
  });

  return `https://calendar.google.com/calendar/render?${params}`;
}

export async function POST(request: Request) {
  const f = parseFields(await request.json().catch(() => null));

  if (!f) {
    return NextResponse.json({ error: "Invalid or missing fields" }, { status: 400 });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    console.error("[coffee-chat] Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID");
    return NextResponse.json({ error: "Server misconfigured" }, { status: 500 });
  }

  const text = [
    "☕ New coffee chat request",
    "",
    `Name: ${f.name}`,
    `Email: ${f.email}`,
    `${HOME_TIME_ZONE.city} time: ${formatHomeTime(f)}`,
    `Their time: ${formatLocalTime(f)} (${formatOffset(f.gmtOffset)})`,
    `Place: ${f.place}`,
  ].join("\n");

  const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      reply_markup: {
        inline_keyboard: [[{ text: "📅 Create Calendar Event", url: calendarUrl(f) }]],
      },
    }),
  });

  if (!res.ok) {
    console.error("[coffee-chat] Telegram error:", await res.text());
    return NextResponse.json({ error: "Failed to send" }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
