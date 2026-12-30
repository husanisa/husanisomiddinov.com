"use client";

import { useRef, useState, useEffect, type KeyboardEvent } from "react";
import { Button } from "./Button";
import { EMAIL_PATTERN } from "@/lib/validation";

const STEPS = [
  { key: "name", prompt: "What's your name?", placeholder: "First name is fine" },
  { key: "email", prompt: "What's your email?", placeholder: "you@example.com" },
  {
    key: "about",
    prompt: "Tell me something interesting about yourself.",
    placeholder: "What you build, what you care about, what you can't shut up about",
    multiline: true,
  },
  {
    key: "topic",
    prompt: "What should we talk about?",
    placeholder: "A question, a project, a half-baked theory",
  },
  { key: "date", prompt: "Pick a day.", custom: "date" as const },
  { key: "time", prompt: "What time works?", placeholder: "e.g. 3pm, 14:00, morning" },
  { key: "place", prompt: "Where should we meet?", placeholder: "A cafe, a park, or surprise me" },
] as const;

type StepKey = (typeof STEPS)[number]["key"];
type FormData = Record<StepKey, string>;
type Status = "filling" | "review" | "submitting" | "sent" | "error";

const INITIAL: FormData = { name: "", email: "", about: "", topic: "", date: "", time: "", place: "" };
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

function AnswerList({ steps, form, onEdit }: { steps: readonly (typeof STEPS)[number][]; form: FormData; onEdit: (i: number) => void }) {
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
            {s.key === "date" ? formatDate(form[s.key]) : form[s.key]}
          </p>
        </button>
      ))}
    </>
  );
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
              className={`rounded py-1.5 text-sm transition-colors ${
                toStr(day) === value
                  ? "bg-brand-500 font-bold text-brand-50"
                  : toStr(day) === todayStr
                    ? "font-bold text-gray-800 hover:bg-gray-200"
                    : isPast(day)
                      ? "text-gray-300"
                      : "text-gray-600 hover:bg-gray-200"
              }`}
            >
              {day}
            </button>
          ),
        )}
      </div>
    </div>
  );
}

export function CoffeeForm() {
  const [form, setForm] = useState<FormData>(INITIAL);
  const [step, setStep] = useState(0);
  const [status, setStatus] = useState<Status>("filling");
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  const stepRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [step, status]);

  // The answers above push the current step down, and picking a date adds a
  // button below it, so keep the step visible inside the scrolling dialog.
  useEffect(() => {
    stepRef.current?.scrollIntoView({ block: "nearest" });
  }, [step, status, form.date]);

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
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  }

  function reset() {
    setForm(INITIAL);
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
        <AnswerList steps={STEPS} form={form} onEdit={editStep} />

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
  const isDate = "custom" in current;

  return (
    <div className="flex w-full flex-col gap-6">
      <AnswerList steps={STEPS.slice(0, step)} form={form} onEdit={editStep} />

      <div ref={stepRef} className="flex scroll-mb-6 flex-col gap-3">
        <p className="text-base text-gray-600">{current.prompt}</p>

        {isDate ? (
          <div className="flex flex-col gap-3">
            <CalendarPicker value={form.date} onChange={(v) => update("date", v)} onConfirm={advance} />
            {form.date && (
              <Button onClick={advance} className="self-start">
                {formatDate(form.date)} &rarr;
              </Button>
            )}
          </div>
        ) : (
          <div className="flex items-end gap-3">
            <div className="min-w-0 flex-1">
              {"multiline" in current ? (
                <textarea
                  ref={(el) => { inputRef.current = el; }}
                  rows={3}
                  placeholder={current.placeholder}
                  value={form[current.key]}
                  onChange={(e) => update(current.key, e.target.value)}
                  onKeyDown={handleKey}
                  className="w-full resize-none border-b-2 border-gray-300 bg-transparent pb-2 text-base text-gray-800 outline-none transition-colors placeholder:text-gray-400 focus:border-brand-500"
                />
              ) : (
                <input
                  ref={(el) => { inputRef.current = el; }}
                  type={current.key === "email" ? "email" : "text"}
                  placeholder={current.placeholder}
                  value={form[current.key]}
                  onChange={(e) => update(current.key, e.target.value)}
                  onKeyDown={handleKey}
                  className="w-full border-b-2 border-gray-300 bg-transparent pb-2 text-base text-gray-800 outline-none transition-colors placeholder:text-gray-400 focus:border-brand-500"
                />
              )}
            </div>
            <Button size="sm" onClick={advance} disabled={!isValid(current.key, form[current.key])} className="shrink-0">
              {step < STEPS.length - 1 ? "next" : "review"} &rarr;
            </Button>
          </div>
        )}
      </div>

      <p className="text-xs text-gray-400">{step + 1} / {STEPS.length}</p>
    </div>
  );
}
