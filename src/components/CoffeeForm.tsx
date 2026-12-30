"use client";

import { useRef, useState, useEffect, type KeyboardEvent } from "react";
import { Button } from "./Button";
import { EMAIL_PATTERN } from "@/lib/validation";
import { GMT_OFFSETS, HOME_TIME_ZONE, formatHomeTime, formatLocalTime, formatOffset, toInstant } from "@/lib/timezone";

const STEPS = [
  { key: "name", prompt: "What's your name?", placeholder: "First name is fine" },
  { key: "email", prompt: "What's your email?", placeholder: "you@example.com" },
  { key: "date", prompt: "Pick a day.", custom: "date" as const },
  { key: "time", prompt: "What time works?", custom: "time" as const },
  { key: "place", prompt: "Where should we meet?", placeholder: "A cafe, a park, or surprise me" },
] as const;

type StepKey = (typeof STEPS)[number]["key"];
type FormData = Record<StepKey, string>;
type Status = "filling" | "review" | "submitting" | "sent" | "error";


const INITIAL: FormData = { name: "", email: "", date: "", time: "", place: "" };
const FIELD_CLASS =
  "w-full border-b-2 border-gray-300 bg-transparent pb-2 text-base text-gray-800 outline-none transition-colors placeholder:text-gray-400 focus:border-brand-500";

/** The browser's GMT offset in minutes on the chosen day, since daylight saving can shift it. NaN until a day is chosen. */
function browserGmtOffset({ date, time }: FormData) {
  return -new Date(`${date}T${time || "12:00"}`).getTimezoneOffset();
}

/** Half-hour starts from 08:00 to 21:30, in the visitor's own timezone. */
const TIME_SLOTS = Array.from({ length: 28 }, (_, i) => {
  const hour = String(8 + Math.floor(i / 2)).padStart(2, "0");
  return `${hour}:${i % 2 ? "30" : "00"}`;
});
const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function isValid(key: StepKey, value: string) {
  const v = value.trim();
  return key === "email" ? EMAIL_PATTERN.test(v) : v.length > 0;
}

function formatDate(v: string) {
  if (!v) return v;
  const d = new Date(`${v}T00:00:00`);
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

/** The chosen time in Husan's timezone, or null when it reads the same as the visitor's. */
function homeTime(form: FormData, gmtOffset: number) {
  const local = { date: form.date, time: form.time, gmtOffset };
  const home = formatHomeTime(local);
  return home === formatLocalTime(local) ? null : `${home} in ${HOME_TIME_ZONE.city}`;
}

function formatAnswer(key: StepKey, form: FormData, gmtOffset: number) {
  if (key === "date") return formatDate(form.date);
  if (key !== "time" || !form.time) return form[key];
  const local = `${form.time} ${formatOffset(gmtOffset)}`;
  const home = homeTime(form, gmtOffset);
  return home ? `${local} (${home})` : local;
}

function AnswerList({ steps, form, gmtOffset, onEdit }: { steps: readonly (typeof STEPS)[number][]; form: FormData; gmtOffset: number; onEdit: (i: number) => void }) {
  return (
    <>
      {steps.map((s, i) => (
        <button
          key={s.key}
          type="button"
          onClick={() => onEdit(i)}
          className="group flex flex-col gap-1 text-left"
        >
          <p className="text-sm text-gray-400">{s.prompt}</p>
          <p className="text-base text-gray-800 transition-colors group-hover:text-brand-500">
            {formatAnswer(s.key, form, gmtOffset)}
          </p>
        </button>
      ))}
    </>
  );
}

/** The shared look of a day in the calendar and a slot in the time grid. */
function choiceClass({ selected, highlighted, disabled }: { selected: boolean; highlighted?: boolean; disabled: boolean }) {
  const look = selected
    ? "bg-brand-500 font-bold text-brand-50"
    : highlighted
      ? "font-bold text-gray-800 hover:bg-gray-200"
      : disabled
        ? "text-gray-300"
        : "text-gray-600 hover:bg-gray-200";
  return `rounded py-1.5 text-sm transition-colors ${look}`;
}

function CalendarPicker({ value, onChange, onConfirm }: { value: string; onChange: (v: string) => void; onConfirm: () => void }) {
  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  useEffect(() => {
    function handleKeyDown(e: globalThis.KeyboardEvent) {
      if (e.key === "Enter" && value) {
        e.preventDefault();
        onConfirm();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [value, onConfirm]);

  const firstDay = new Date(viewYear, viewMonth, 1);
  const startDow = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  function toStr(day: number) {
    return `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  function isPast(day: number) {
    return toStr(day) < todayStr;
  }

  function prevMonth() {
    if (viewMonth === 0) { setViewYear(viewYear - 1); setViewMonth(11); }
    else setViewMonth(viewMonth - 1);
  }

  function nextMonth() {
    if (viewMonth === 11) { setViewYear(viewYear + 1); setViewMonth(0); }
    else setViewMonth(viewMonth + 1);
  }

  const cells: (number | null)[] = [];
  for (let i = 0; i < startDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  return (
    <div className="w-full max-w-[320px]">
      <div className="mb-3 flex items-center justify-between">
        <button type="button" onClick={prevMonth} className="px-2 py-1 text-sm text-gray-400 transition-colors hover:text-gray-800">
          &larr;
        </button>
        <span className="text-sm font-bold text-gray-800">
          {MONTHS[viewMonth]} {viewYear}
        </span>
        <button type="button" onClick={nextMonth} className="px-2 py-1 text-sm text-gray-400 transition-colors hover:text-gray-800">
          &rarr;
        </button>
      </div>

      <div className="grid grid-cols-7 gap-0.5 text-center text-xs">
        {DAYS.map((d) => (
          <span key={d} className="py-1.5 text-gray-400">{d}</span>
        ))}
        {cells.map((day, i) =>
          day === null ? (
            <span key={`e${i}`} />
          ) : (
            <button
              key={day}
              type="button"
              disabled={isPast(day)}
              onClick={() => onChange(toStr(day))}
              className={choiceClass({
                selected: toStr(day) === value,
                highlighted: toStr(day) === todayStr,
                disabled: isPast(day),
              })}
            >
              {day}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

function TimePicker({ value, isPast, onChange }: { value: string; isPast: (time: string) => boolean; onChange: (v: string) => void }) {
  if (TIME_SLOTS.every(isPast)) {
    return <p className="text-sm text-gray-500">No times left on this day. Pick another day above.</p>;
  }

  return (
    <div className="grid w-full max-w-[320px] grid-cols-4 gap-1">
      {TIME_SLOTS.map((time) => {
        const disabled = isPast(time);
        const selected = time === value && !disabled;
        return (
          <button
            key={time}
            type="button"
            disabled={disabled}
            aria-pressed={selected}
            onClick={() => onChange(time)}
            className={choiceClass({ selected, disabled })}
          >
            {time}
          </button>
        );
      })}
    </div>
  );
}

function TimeZoneSelect({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm text-gray-500">Your timezone</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} className={FIELD_CLASS}>
        {GMT_OFFSETS.map((offset) => (
          <option key={offset} value={offset}>{formatOffset(offset)}</option>
        ))}
      </select>
    </label>
  );
}

export function CoffeeForm() {
  const [form, setForm] = useState<FormData>(INITIAL);
  const [chosenGmtOffset, setChosenGmtOffset] = useState<number | null>(null);
  const gmtOffset = chosenGmtOffset ?? browserGmtOffset(form);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<Status>("filling");
  const inputRef = useRef<HTMLInputElement>(null);

  const stepRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [step, status]);

  // The answers above push the current step down, and picking a date or time adds
  // a button below it, and a new timezone adds a line, so keep the step visible in the dialog.
  useEffect(() => {
    stepRef.current?.scrollIntoView({ block: "nearest" });
  }, [step, status, form.date, form.time, gmtOffset]);

  function update(key: StepKey, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function advance() {
    const current = STEPS[step];
    if (!isValid(current.key, form[current.key])) return;

    if (step < STEPS.length - 1) setStep(step + 1);
    else setStatus("review");
  }

  function handleKey(e: KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      advance();
    }
  }

  async function submit() {
    setStatus("submitting");
    try {
      const res = await fetch("/api/coffee", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, gmtOffset }),
      });
      if (!res.ok) throw new Error();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  function reset() {
    setForm(INITIAL);
    setChosenGmtOffset(null);
    setStep(0);
    setStatus("filling");
  }

  function editStep(i: number) {
    setStep(i);
    setStatus("filling");
  }

  if (status === "sent") {
    return (
      <div className="w-full">
        <div className="flex flex-col gap-1">
          <p className="text-sm text-gray-500">husan</p>
          <p className="text-base text-gray-800">Thank you, {form.name}!</p>
        </div>
        <Button variant="secondary" onClick={reset} className="mt-6">
          Start over
        </Button>
      </div>
    );
  }

  if (status === "review" || status === "submitting" || status === "error") {
    return (
      <div className="flex w-full flex-col gap-4">
        <AnswerList steps={STEPS} form={form} gmtOffset={gmtOffset} onEdit={editStep} />

        {status === "error" && (
          <p className="text-sm text-red-600">Something went wrong. Try again.</p>
        )}

        <div className="mt-2 flex items-center gap-4">
          <Button onClick={submit} disabled={status === "submitting"}>
            {status === "submitting" ? "Sending..." : "Looks good, send it"}
          </Button>
          <Button variant="secondary" onClick={() => editStep(0)}>
            Edit
          </Button>
        </div>
      </div>
    );
  }

  const current = STEPS[step];
  const isPast = (time: string) => toInstant({ date: form.date, time, gmtOffset }) < new Date();
  const timeChosen = form.time !== "" && !isPast(form.time);
  const home = timeChosen ? homeTime(form, gmtOffset) : null;

  return (
    <div className="flex w-full flex-col gap-6">
      <AnswerList steps={STEPS.slice(0, step)} form={form} gmtOffset={gmtOffset} onEdit={editStep} />

      <div ref={stepRef} className="flex scroll-mb-6 flex-col gap-3">
        <p className="text-base text-gray-600">{current.prompt}</p>

        {!("custom" in current) ? (
          <div className="flex items-end gap-3">
            <div className="min-w-0 flex-1">
              <input
                ref={inputRef}
                type={current.key === "email" ? "email" : "text"}
                aria-label={current.prompt}
                placeholder={current.placeholder}
                value={form[current.key]}
                onChange={(e) => update(current.key, e.target.value)}
                onKeyDown={handleKey}
                className={FIELD_CLASS}
              />
            </div>
            <Button size="sm" onClick={advance} disabled={!isValid(current.key, form[current.key])} className="shrink-0">
              {step < STEPS.length - 1 ? "next" : "review"} &rarr;
            </Button>
          </div>
        ) : current.custom === "date" ? (
          <div className="flex flex-col gap-3">
            <CalendarPicker value={form.date} onChange={(v) => update("date", v)} onConfirm={advance} />
            {form.date && (
              <Button onClick={advance} className="self-start">
                {formatDate(form.date)} &rarr;
              </Button>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <TimePicker value={form.time} isPast={isPast} onChange={(v) => update("time", v)} />
            <TimeZoneSelect value={gmtOffset} onChange={setChosenGmtOffset} />
            {home && <p className="text-sm text-gray-500">That is {home}.</p>}
            {timeChosen && (
              <Button onClick={advance} className="self-start">
                {form.time} &rarr;
              </Button>
            )}
          </div>
        )}
      </div>

      <p className="text-xs text-gray-400">{step + 1} / {STEPS.length}</p>
    </div>
  );
}
