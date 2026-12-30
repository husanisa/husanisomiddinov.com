import { NextResponse } from "next/server";
import { googleCalendarUrl } from "@/lib/calendar-event";
import { EMAIL_PATTERN } from "@/lib/validation";
import { GMT_OFFSETS, HOME_TIME_ZONE, formatHomeTime, formatLocalTime, formatOffset, toInstant } from "@/lib/timezone";

const FIELDS = ["name", "email", "date", "time", "place"] as const;

type Fields = Record<(typeof FIELDS)[number], string> & { gmtOffset: number };

// Resend's shared sender needs no domain setup, but only delivers to the address that owns the account.
const SENDER = "Coffee chat <onboarding@resend.dev>";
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
    // Every field is a single line, so no value can add lines to the email.
    const trimmed = value.replace(/[\s\p{Cc}]+/gu, " ").trim();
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

function escapeHtml(value: string) {
  return value.replace(/[&<>"]/g, (char) => `&#${char.charCodeAt(0)};`);
}

export async function POST(request: Request) {
  const f = parseFields(await request.json().catch(() => null));

  if (!f) {
    return NextResponse.json({ error: "Invalid or missing fields" }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const inbox = process.env.COFFEE_CHAT_EMAIL;

  if (!apiKey || !inbox) {
    console.error("[coffee-chat] Missing RESEND_API_KEY or COFFEE_CHAT_EMAIL");
    return NextResponse.json({ error: "Server misconfigured" }, { status: 500 });
  }

  const start = toInstant(f);
  const acceptUrl = googleCalendarUrl({
    title: `Coffee chat with ${f.name}`,
    start,
    end: new Date(start.getTime() + CHAT_LENGTH_MS),
    location: f.place,
    guestEmail: f.email,
  });

  const intro = `${f.name} would like to have a coffee chat with you.`;
  const details = [
    `${HOME_TIME_ZONE.city} time: ${formatHomeTime(f)}`,
    `Their time: ${formatLocalTime(f)} (${formatOffset(f.gmtOffset)})`,
    `Place: ${f.place}`,
    `Email: ${f.email}`,
  ];
  const text = [intro, "", ...details, "", "Accept and add to Google Calendar:", acceptUrl].join("\n");
  const html = [
    `<p>${escapeHtml(intro)}</p>`,
    `<p>${details.map(escapeHtml).join("<br>")}</p>`,
    `<p><a href="${escapeHtml(acceptUrl)}">Accept and add to Google Calendar</a></p>`,
    "<p>Press Save there to send the invitation with the Google Meet link. To decline, reply to this email.</p>",
  ].join("");

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: SENDER,
      to: [inbox],
      reply_to: f.email,
      subject: `Coffee chat request: ${f.name}, ${formatHomeTime(f)}`,
      text,
      html,
    }),
  });

  if (!res.ok) {
    console.error("[coffee-chat] Resend error:", res.status, await res.text());
    return NextResponse.json({ error: "Failed to send" }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
