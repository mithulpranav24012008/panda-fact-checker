"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/client/api";
import type { TeacherProfile } from "@/lib/profile-schema";

type Subjects = Record<"10" | "12", string[]>;

/**
 * What the teacher teaches: classes, subjects for each class, interface language.
 * Shown once after the first sign-in (mode "welcome") and in Settings (mode "settings").
 */
export function ProfileForm({ initial, defaultLanguage, subjects, mode, next = "/" }: { initial: TeacherProfile | null; defaultLanguage?: "en" | "hi" | "ta" | "both"; subjects: Subjects; mode: "welcome" | "settings"; next?: string }) {
  const router = useRouter();
  const [classes, setClasses] = useState<(10 | 12)[]>(initial?.classes ?? []);
  const [picked, setPicked] = useState<Set<string>>(new Set(initial?.subjects ?? []));
  // "Both" is no longer offered; a profile saved with it shows (and saves) English.
  const [language, setLanguage] = useState<"en" | "hi" | "ta" | "both">(
    (initial?.language === "both" ? undefined : initial?.language) ?? (defaultLanguage === "both" ? undefined : defaultLanguage) ?? "en",
  );
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [message, setMessage] = useState("");

  const toggleClass = (c: 10 | 12) => {
    setClasses((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c].sort()));
    setState("idle");
  };
  const toggleSubject = (key: string) => {
    setPicked((p) => {
      const n = new Set(p);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });
    setState("idle");
  };

  // Only subjects of the classes still selected count.
  const chosen = [...picked].filter((k) => classes.includes(Number(k.split(":")[0]) as 10 | 12));
  const missingFor = classes.filter((c) => !chosen.some((k) => k.startsWith(`${c}:`)));
  const canSave = classes.length > 0 && chosen.length > 0 && missingFor.length === 0 && state !== "saving";

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSave) return;
    setState("saving");
    const r = await apiFetch("/api/profile", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ classes, subjects: chosen, language }),
    }).catch(() => null);
    const data = await r?.json().catch(() => null);
    if (!r?.ok) {
      setState("error");
      setMessage(data?.message ?? "Could not save. Please try again.");
      return;
    }
    if (mode === "welcome") {
      router.replace(next);
      router.refresh();
    } else {
      setState("saved");
      router.refresh();
    }
  };

  const chip = (on: boolean) =>
    `rounded-pill border px-4 py-2 text-sm font-semibold transition-colors ${on ? "border-brand bg-brand-tint text-brand" : "border-line bg-card hover:border-brand"}`;

  return (
    <form onSubmit={submit} className="flex flex-col gap-6 rounded-card border border-card-border bg-card p-6 shadow-card sm:p-8" aria-label={mode === "welcome" ? "Tell us what you teach" : "What you teach"}>
      <fieldset>
        <legend className="font-semibold text-ink">Which classes do you teach?</legend>
        <div className="mt-3 flex gap-2">
          {([10, 12] as const).map((c) => (
            <button key={c} type="button" aria-pressed={classes.includes(c)} onClick={() => toggleClass(c)} className={chip(classes.includes(c))}>
              Class {c}
            </button>
          ))}
        </div>
      </fieldset>

      {classes.map((c) => (
        <fieldset key={c}>
          <legend className="font-semibold text-ink">
            Your Class {c} subjects
          </legend>
          <div className="mt-3 flex flex-wrap gap-2">
            {subjects[String(c) as "10" | "12"].map((s) => {
              const key = `${c}:${s}`;
              return (
                <button key={key} type="button" aria-pressed={picked.has(key)} onClick={() => toggleSubject(key)} className={chip(picked.has(key))}>
                  {s}
                </button>
              );
            })}
          </div>
          {missingFor.includes(c) && <p className="mt-2 text-sm text-muted">Pick at least one subject for Class {c}.</p>}
        </fieldset>
      ))}

      <fieldset>
        <legend className="font-semibold text-ink">Languages</legend>
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup">
          {(
            [
              ["en", "English"],
              ["hi", "हिन्दी"],
              ["ta", "தமிழ்"],
            ] as const
          ).map(([v, label]) => (
            <button key={v} type="button" role="radio" aria-checked={language === v} onClick={() => setLanguage(v)} className={chip(language === v)}>
              {label}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={!canSave} className="btn-primary rounded-pill px-7 py-3 font-bold disabled:opacity-50">
          {mode === "welcome" ? "Save and start" : "Save changes"}
        </button>
        <span role="status" className="text-sm text-muted">
          {state === "saving" ? "Saving…" : state === "saved" ? "Saved ✓ New fact checks will start from these." : ""}
        </span>
        {state === "error" && <p role="alert" className="text-sm text-danger">{message}</p>}
      </div>
      <p className="text-xs text-muted">
        {mode === "welcome"
          ? "We ask this once. It sets the subjects the fact checker offers to search and the interface language; change these later in Settings."
          : "These are only starting points: each check can still search all the books."}
      </p>
    </form>
  );
}

