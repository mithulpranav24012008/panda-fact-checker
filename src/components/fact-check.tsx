"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/client/api";
import { outcomeOf, type Outcome } from "@/lib/check-outcome";
import { pick, taIf } from "@/lib/ui-text";
import type { CheckReport, CheckedClaim } from "@/factcheck/agent";
import type { ClaimVerdict } from "@/factcheck/verdicts";
import type { SourceRef } from "@/factcheck/sources";

type Report = CheckReport & { review_added: number };

export const VERDICT_STYLE: Record<ClaimVerdict, { en: string; hi: string; cls: string }> = {
  supported: { en: "Supported", hi: "समर्थित", cls: "bg-success/15 text-success border-success/40" },
  contradicted: { en: "Contradicted", hi: "विरोधाभासी", cls: "bg-danger/15 text-danger border-danger/40" },
  unverifiable: { en: "Can't verify", hi: "जाँच नहीं हो सकी", cls: "bg-warning/15 text-warning border-warning/50" },
};

const SAMPLE =
  "Ohm's law states that the current through a conductor is directly proportional to the potential difference across it, provided its temperature remains the same. The SI unit of resistance is the volt. When resistors are connected in series, the equivalent resistance is less than the smallest resistance. For example, if 3 Ω and 6 Ω are in series, the total is 3 + 6 = 8 Ω. Electric power is P = VI, and 1 kWh = 3.6 × 10^6 J. This is explained in NCERT Class 10 Science, Chapter 15 'Electricity', Example 12.3.";

/** Paste an AI-generated answer and see each claim checked against the NCERT textbooks. */
export function FactCheck({ language, subjects }: { language: string; subjects: { cls: 10 | 12; subject: string }[] }) {
  const L = (en: string, hi: string) => pick(language, en, hi);
  const [text, setText] = useState("");
  const [scope, setScope] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<Report | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setReport(null);
    const [cls, subject] = scope ? [Number(scope.slice(0, 2)) as 10 | 12, scope.slice(3)] : [undefined, undefined];
    try {
      const res = await apiFetch("/api/check", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, cls, subject }) });
      const body = await res.json();
      if (!res.ok) setError(body.message ?? L("The check could not finish.", "जाँच पूरी नहीं हो सकी।"));
      else setReport(body);
    } catch {
      setError(L("Could not reach the server. Check your connection.", "सर्वर से संपर्क नहीं हो सका।"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={submit} className="flex flex-col gap-3 rounded-card border border-card-border bg-card p-5 shadow-card">
        <label className="flex flex-col gap-1 text-sm font-semibold">
          {L("AI-generated answer", "AI द्वारा लिखा उत्तर")}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={8}
            maxLength={8000}
            placeholder={L("Paste an answer from ChatGPT, Gemini or any AI tool…", "ChatGPT, Gemini या किसी AI टूल का उत्तर यहाँ चिपकाएँ…")}
            className="rounded-2xl border border-line bg-surface px-4 py-3 text-base font-normal leading-relaxed"
          />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <select value={scope} onChange={(e) => setScope(e.target.value)} aria-label={L("Subject", "विषय")} className="rounded-pill border border-line bg-surface px-4 py-2 text-sm">
            <option value="">{L("Search all my books", "सभी पुस्तकों में खोजें")}</option>
            {subjects.map((s) => (
              <option key={`${s.cls}:${s.subject}`} value={`${s.cls}:${s.subject}`}>
                {L("Class", "कक्षा")} {s.cls} · {s.subject}
              </option>
            ))}
          </select>
          <button type="submit" disabled={busy || text.trim().length < 20} className="rounded-pill bg-brand px-5 py-2.5 font-bold text-on-brand disabled:opacity-50">
            {busy ? L("Checking…", "जाँच हो रही है…") : L("Check facts", "तथ्य जाँचें")}
          </button>
          <button type="button" onClick={() => setText(SAMPLE)} className="rounded-pill border border-line px-4 py-2 text-sm font-semibold hover:border-brand">
            {L("Try a sample with mistakes", "गलतियों वाला नमूना")}
          </button>
          <span className="text-xs text-muted">{text.length.toLocaleString("en-IN")} / 8,000</span>
        </div>
        {busy && <p className="text-sm text-muted">{L("Splitting into claims, finding textbook pages and judging each claim. This takes 10–30 seconds.", "दावों में बाँटकर, पुस्तक के पृष्ठ खोजकर हर दावे की जाँच हो रही है। इसमें 10–30 सेकंड लगते हैं।")}</p>}
        {error && <p className="text-sm text-danger">{error}</p>}
      </form>

      {report && <ReportView report={report} language={language} />}
    </div>
  );
}

function ReportView({ report, language }: { report: Report; language: string }) {
  const L = (en: string, hi: string) => pick(language, en, hi);
  const s = report.summary;
  const outcome = outcomeOf(s);
  const headline: Record<Outcome, string> = {
    problems: L("Problems found: check the claims marked below before using this answer.", "समस्याएँ मिलीं: इस उत्तर का उपयोग करने से पहले नीचे चिह्नित दावों की जाँच करें।"),
    not_checked: L("This answer has not been checked. Do not rely on it yet.", "इस उत्तर की जाँच नहीं हुई है। अभी इस पर भरोसा न करें।"),
    partly_checked: L("Only some claims were checked. Look at the ones marked below before using this answer.", "केवल कुछ दावों की जाँच हुई। इस उत्तर का उपयोग करने से पहले नीचे चिह्नित दावे देखें।"),
    unconfirmed: L("No mistakes found, but some claims could not be confirmed in the NCERT textbooks.", "कोई गलती नहीं मिली, लेकिन कुछ दावों की पुष्टि NCERT पुस्तकों से नहीं हो सकी।"),
    no_claims: L("No facts to check were found in this answer.", "इस उत्तर में जाँचने योग्य कोई तथ्य नहीं मिला।"),
    all_supported: L("Every claim checked is supported by the NCERT textbook.", "जाँचा गया हर दावा NCERT पुस्तक से समर्थित है।"),
  };
  const headlineTone =
    outcome === "problems"
      ? "border-danger/40 bg-danger/10 text-danger"
      : outcome === "all_supported"
        ? "border-success/40 bg-success/10 text-success"
        : "border-warning/50 bg-warning/10 text-warning";
  return (
    <div className="flex flex-col gap-5">
      {report.meta.degraded && <p className="rounded-card border border-warning/50 bg-warning/10 p-4 text-sm">{taIf(language, report.meta.degraded)}</p>}

      <section aria-label={L("Summary", "सारांश")} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label={L("Claims checked", "जाँचे गए दावे")} value={s.claims - s.unchecked} />
        <Stat label={L("Supported", "समर्थित")} value={s.supported} tone="success" />
        <Stat label={L("Contradicted", "विरोधाभासी")} value={s.contradicted} tone="danger" />
        <Stat label={L("Can't verify", "जाँच नहीं हो सकी")} value={s.unverifiable} tone="warning" hint={s.unchecked ? L(`${s.unchecked} not checked`, `${s.unchecked} जाँचे नहीं गए`) : undefined} />
        <Stat label={L("Fake citations", "गलत संदर्भ")} value={s.fabricated_citations} tone={s.fabricated_citations ? "danger" : undefined} />
        <Stat label={L("Maths errors", "गणना की गलतियाँ")} value={s.arithmetic_errors} tone={s.arithmetic_errors ? "danger" : undefined} />
        <Stat label={L("Sent for review", "समीक्षा के लिए भेजे")} value={report.review_added} />
        <Stat label={L("Time", "समय")} value={`${(report.meta.latency_ms.total / 1000).toFixed(1)} s`} hint={`${(report.meta.tokens.input + report.meta.tokens.output).toLocaleString("en-IN")} ${L("tokens", "टोकन")}`} />
      </section>

      <p className={`rounded-card border p-4 font-semibold ${headlineTone}`}>
        {headline[outcome]}
        {report.review_added > 0 && (
          <>
            {" "}
            <Link href="/review" className="underline underline-offset-2">
              {L(`${report.review_added} uncertain claim(s) were added to your review queue.`, `${report.review_added} अनिश्चित दावे आपकी समीक्षा सूची में जोड़े गए।`)}
            </Link>
          </>
        )}
      </p>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-bold text-ink">{L("Claims", "दावे")}</h2>
        {report.claims.map((c) => (
          <ClaimCard key={c.index} claim={c} language={language} />
        ))}
      </section>

      {report.citations.length > 0 && (
        <section className="flex flex-col gap-2 rounded-card border border-card-border bg-card p-5 shadow-card">
          <h2 className="font-display text-xl font-bold text-ink">{L("Textbook references", "पुस्तक के संदर्भ")}</h2>
          <ul className="flex flex-col gap-2">
            {report.citations.map((c, i) => (
              <li key={i} className="flex flex-wrap items-start gap-2 text-sm">
                <span className={`rounded-pill border px-2.5 py-0.5 text-xs font-bold ${c.status === "valid" ? VERDICT_STYLE.supported.cls : c.status === "fabricated" ? VERDICT_STYLE.contradicted.cls : VERDICT_STYLE.unverifiable.cls}`}>
                  {c.status === "valid" ? L("Real", "सही") : c.status === "fabricated" ? L("Fabricated", "गढ़ा हुआ") : L("Unclear", "अस्पष्ट")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="text-ink">{c.text}</span>
                  <span className="block text-muted">{c.reason}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {report.arithmetic.length > 0 && (
        <section className="flex flex-col gap-2 rounded-card border border-card-border bg-card p-5 shadow-card">
          <h2 className="font-display text-xl font-bold text-ink">{L("Calculations", "गणनाएँ")}</h2>
          <ul className="flex flex-col gap-1 text-sm">
            {report.arithmetic.map((m, i) => (
              <li key={i} className={m.ok ? "text-success" : "text-danger"}>
                {m.ok ? "✓" : "✗"} <span className="font-mono">{m.expression}</span>
                {!m.ok && ` — ${L("correct result", "सही परिणाम")}: ${m.computed}`}
              </li>
            ))}
          </ul>
        </section>
      )}

      {report.corrected && (s.unchecked < s.claims || report.corrected.changes.length > 0) && (
        <section className="flex flex-col gap-3 rounded-card border border-card-border bg-card p-5 shadow-card">
          <h2 className="font-display text-xl font-bold text-ink">{L("Corrected answer", "सुधारा गया उत्तर")}</h2>
          <p className="whitespace-pre-wrap leading-relaxed text-ink">{report.corrected.text}</p>
          {report.corrected.changes.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer font-semibold">{L(`What changed (${report.corrected.changes.length})`, `क्या बदला (${report.corrected.changes.length})`)}</summary>
              <ul className="mt-2 list-disc pl-5 text-muted">
                {report.corrected.changes.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </details>
          )}
          {report.sources.length > 0 && (
            <details className="text-sm">
              <summary className="cursor-pointer font-semibold">{L("Sources cited as [S1], [S2] …", "स्रोत [S1], [S2] …")}</summary>
              <ol className="mt-2 flex flex-col gap-1 pl-1">
                {report.sources.map((src, i) => (
                  <li key={src.id}>
                    <span className="font-semibold">[S{i + 1}]</span> <SourceLink src={src} />
                  </li>
                ))}
              </ol>
            </details>
          )}
        </section>
      )}

      <p className="text-xs text-muted">
        {L("Model", "मॉडल")}: {report.meta.model ?? "—"} · {L("claims", "दावे")} {report.meta.latency_ms.extract} ms · {L("search", "खोज")} {report.meta.latency_ms.retrieve} ms · {L("judging", "जाँच")} {report.meta.latency_ms.judge} ms · {L("correction", "सुधार")} {report.meta.latency_ms.correct} ms
      </p>
    </div>
  );
}

function ClaimCard({ claim: c, language }: { claim: CheckedClaim; language: string }) {
  const L = (en: string, hi: string) => pick(language, en, hi);
  const style = VERDICT_STYLE[c.verdict];
  return (
    <article className="flex flex-col gap-2 rounded-card border border-card-border bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-center gap-2">
        {c.decided_by === "no_model" ? (
          <span className="rounded-pill border border-line px-3 py-0.5 text-xs font-bold text-muted">{L("Not checked", "जाँचा नहीं गया")}</span>
        ) : (
          <>
            <span className={`rounded-pill border px-3 py-0.5 text-xs font-bold ${style.cls}`}>{pick(language, style.en, style.hi)}</span>
            <Confidence value={c.confidence} language={language} />
          </>
        )}
        {c.decided_by === "arithmetic" && <span className="text-xs text-muted">{L("checked by recomputing", "गणना दोबारा करके जाँचा")}</span>}
        {c.needs_review && c.decided_by !== "no_model" && <span className="rounded-pill border border-line px-2.5 py-0.5 text-xs font-semibold text-muted">{L("Needs a person to check", "व्यक्ति द्वारा जाँच ज़रूरी")}</span>}
      </div>
      <p className="leading-relaxed text-ink">{c.text}</p>
      {c.verdict !== "supported" && <p className="text-sm text-muted">{c.reason}</p>}
      {c.correction && (
        <p className="rounded-2xl bg-success/10 px-4 py-2 text-sm">
          <span className="font-semibold text-success">{L("Correct version", "सही रूप")}: </span>
          {c.correction}
        </p>
      )}
      {c.evidence.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm text-muted">
          {c.evidence.map((e) => (
            <li key={e.id}>
              {L("Evidence", "प्रमाण")}: <SourceLink src={e} />
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

export function SourceLink({ src }: { src: SourceRef }) {
  return (
    <a href={src.source_url} target="_blank" rel="noreferrer" className="text-brand underline underline-offset-2 hover:decoration-2">
      Class {src.class} {src.subject} · {src.chapter != null ? `Ch. ${src.chapter}: ` : ""}
      {src.chapter_title}
      {src.pages ? ` · p. ${src.pages}` : ""}
    </a>
  );
}

export function Confidence({ value, language }: { value: number; language: string }) {
  const pct = Math.round(value * 100);
  return (
    <span className="flex items-center gap-2 text-xs text-muted" title={pick(language, "How sure the checker is of its verdict", "जाँचकर्ता अपने निर्णय पर कितना निश्चित है")}>
      <span className="h-1.5 w-16 overflow-hidden rounded-full bg-line" aria-hidden>
        <span className={`block h-full ${pct >= 80 ? "bg-success" : pct >= 60 ? "bg-warning" : "bg-danger"}`} style={{ width: `${pct}%` }} />
      </span>
      {pick(language, `${pct}% sure`, `${pct}% निश्चित`)}
    </span>
  );
}

function Stat({ label, value, tone, hint }: { label: string; value: number | string; tone?: "success" | "danger" | "warning"; hint?: string }) {
  const color = tone === "success" ? "text-success" : tone === "danger" ? "text-danger" : tone === "warning" ? "text-warning" : "text-ink";
  return (
    <div className="rounded-card border border-card-border bg-card px-4 py-3 shadow-card">
      <div className={`font-display text-2xl font-extrabold ${color}`}>{value}</div>
      <div className="text-xs text-muted">{label}</div>
      {hint && <div className="text-xs text-muted">{hint}</div>}
    </div>
  );
}
