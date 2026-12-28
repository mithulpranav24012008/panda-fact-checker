"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { pick } from "@/lib/ui-text";

const LANGS = [
  { value: "en", label: "English" },
  { value: "hi", label: "हिन्दी" },
  { value: "ta", label: "தமிழ்" },
] as const;
type Lang = (typeof LANGS)[number]["value"];

export function SignInCard() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // The interface language; the card's own text follows it.
  const [language, setLanguage] = useState<Lang>("en");
  const L = (en: string, hi: string) => pick(language, en, hi);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/auth/demo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, language }) });
      const data = await r.json();
      if (!r.ok) throw new Error(data.message ?? L("Could not sign in.", "साइन इन नहीं हो सका।"));
      router.replace("/");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="flex w-full max-w-md flex-col gap-4 rounded-card border border-card-border bg-card p-6 shadow-card sm:p-8">
      <h2 className="font-display text-2xl font-extrabold">{L("Sign in", "साइन इन")}</h2>
      <p className="text-muted">{L("Start checking in under a minute. Your review queue stays with this browser.", "एक मिनट से कम में जाँच शुरू करें। आपकी समीक्षा सूची इसी ब्राउज़र के साथ रहती है।")}</p>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-semibold text-ink">{L("Language", "भाषा")}</legend>
        <div role="radiogroup" aria-label={L("Language", "भाषा")} className="flex flex-wrap gap-2">
          {LANGS.map((o) => (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={language === o.value}
              onClick={() => setLanguage(o.value)}
              className={`rounded-pill border px-4 py-2 text-sm font-semibold transition-colors ${language === o.value ? "border-brand bg-brand text-on-brand" : "border-line bg-surface text-ink hover:border-brand"}`}
            >
              {o.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted">{L("You can change it any time in Settings.", "इसे कभी भी सेटिंग्स में बदल सकते हैं।")}</span>
      </fieldset>
      <label htmlFor="teacher-name" className="flex flex-col gap-1 text-sm font-semibold text-ink">
        {L("Your name", "आपका नाम")} <span className="font-normal text-muted">{L("(optional, shown only to you)", "(वैकल्पिक, केवल आपको दिखेगा)")}</span>
        <input
          id="teacher-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          autoComplete="name"
          placeholder={L("e.g. Mrs. Sharma", "जैसे श्रीमती शर्मा")}
          className="rounded-pill border border-line bg-surface px-5 py-3 text-base font-normal"
        />
      </label>
      <button
        type="submit"
        disabled={busy}
        className="btn-primary rounded-pill px-8 py-4 font-bold disabled:opacity-60"
      >
        {busy ? L("Signing in…", "साइन इन हो रहा है…") : L("Continue as demo teacher", "डेमो शिक्षक के रूप में जारी रखें")}
      </button>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      <p className="text-xs text-muted">
        {L(
          "Demo sign-in has no password and is meant for running the project locally and for judging. We store your name, classes, subjects, language and review queue, tied to this browser. No student data is collected.",
          "डेमो साइन-इन में पासवर्ड नहीं है; यह प्रोजेक्ट को अपने कंप्यूटर पर चलाने और मूल्यांकन के लिए है। हम आपका नाम, कक्षाएँ, विषय, भाषा और समीक्षा सूची सहेजते हैं, जो इसी ब्राउज़र से जुड़ी रहती हैं। विद्यार्थियों का कोई डेटा नहीं लिया जाता।",
        )}
      </p>
    </form>
  );
}
