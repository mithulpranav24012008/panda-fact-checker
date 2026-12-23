"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/client/api";
import { pick } from "@/lib/ui-text";
import type { ReviewItem, ReviewStatus } from "@/factcheck/review";
import type { ClaimVerdict } from "@/agent/verify";
import { Confidence, SourceLink, VERDICT_STYLE } from "./fact-check";

const TABS: { key: ReviewStatus | "all"; en: string; hi: string }[] = [
  { key: "open", en: "To check", hi: "जाँचने हैं" },
  { key: "confirmed", en: "Confirmed", hi: "पुष्टि" },
  { key: "corrected", en: "Corrected", hi: "सुधारे" },
  { key: "dismissed", en: "Dismissed", hi: "हटाए" },
  { key: "all", en: "All", hi: "सभी" },
];

/** Claims the checker was unsure about: the teacher gives the final verdict. */
export function ReviewQueue({ initial, agreement: initialAgreement, language }: { initial: ReviewItem[]; agreement: { reviewed: number; confirmed: number; corrected: number }; language: string }) {
  const L = (en: string, hi: string) => pick(language, en, hi);
  const [tab, setTab] = useState<ReviewStatus | "all">("open");
  const [items, setItems] = useState(initial);
  const [agreement, setAgreement] = useState(initialAgreement);
  const [error, setError] = useState<string | null>(null);

  async function load(next: ReviewStatus | "all") {
    setTab(next);
    setError(null);
    const res = await apiFetch(`/api/review?status=${next}`);
    const body = await res.json().catch(() => null);
    if (!res.ok || !body) return setError(L("Could not load the queue.", "सूची लोड नहीं हो सकी।"));
    setItems(body.items);
    setAgreement(body.agreement);
  }

  async function resolve(id: string, action: { status: "dismissed" } | { status: "reviewed"; human_verdict: ClaimVerdict; note?: string }) {
    setError(null);
    const res = await apiFetch(`/api/review/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(action) });
    const body = await res.json().catch(() => null);
    if (!res.ok || !body) return setError(body?.message ?? L("Could not save.", "सहेजा नहीं जा सका।"));
    setItems((xs) => (tab === "open" ? xs.filter((x) => x.id !== id) : xs.map((x) => (x.id === id ? body.item : x))));
    if (action.status === "reviewed")
      setAgreement((a) => ({ reviewed: a.reviewed + 1, confirmed: a.confirmed + (body.item.status === "confirmed" ? 1 : 0), corrected: a.corrected + (body.item.status === "corrected" ? 1 : 0) }));
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => load(t.key)}
            aria-pressed={tab === t.key}
            className={`rounded-pill border px-4 py-1.5 text-sm font-semibold ${tab === t.key ? "border-brand bg-brand text-on-brand" : "border-line hover:border-brand"}`}
          >
            {pick(language, t.en, t.hi)}
          </button>
        ))}
        {agreement.reviewed > 0 && (
          <span className="text-sm text-muted">
            {L(
              `You agreed with the checker on ${agreement.confirmed} of ${agreement.reviewed} reviewed claims.`,
              `समीक्षा किए गए ${agreement.reviewed} में से ${agreement.confirmed} दावों पर आप जाँचकर्ता से सहमत थे।`,
            )}
          </span>
        )}
      </div>
      {error && <p className="text-sm text-danger">{error}</p>}
      {items.length === 0 ? (
        <p className="rounded-card border border-card-border bg-card p-6 text-muted shadow-card">
          {tab === "open" ? L("Nothing to check. Uncertain claims from fact checks and kits appear here.", "जाँचने को कुछ नहीं। तथ्य-जाँच और किट के अनिश्चित दावे यहाँ दिखते हैं।") : L("No items here.", "यहाँ कुछ नहीं।")}
        </p>
      ) : (
        items.map((it) => <ReviewCard key={it.id} item={it} language={language} onResolve={(a) => resolve(it.id, a)} />)
      )}
    </div>
  );
}

function ReviewCard({ item, language, onResolve }: { item: ReviewItem; language: string; onResolve: (a: { status: "dismissed" } | { status: "reviewed"; human_verdict: ClaimVerdict; note?: string }) => void }) {
  const L = (en: string, hi: string) => pick(language, en, hi);
  const [note, setNote] = useState("");
  const style = VERDICT_STYLE[item.verdict];
  return (
    <article className="flex flex-col gap-2 rounded-card border border-card-border bg-card p-5 shadow-card">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <span>{item.source === "kit" ? L("From a teaching kit", "शिक्षण किट से") : L("From a fact check", "तथ्य-जाँच से")}</span>
        <span>· {item.created_at.slice(0, 16).replace("T", " ")} UTC</span>
      </div>
      <p className="leading-relaxed text-ink">{item.claim}</p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted">{L("Checker said", "जाँचकर्ता का निर्णय")}:</span>
        <span className={`rounded-pill border px-3 py-0.5 text-xs font-bold ${style.cls}`}>{pick(language, style.en, style.hi)}</span>
        <Confidence value={item.confidence} language={language} />
      </div>
      {item.reason && <p className="text-sm text-muted">{item.reason}</p>}
      {item.evidence.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm text-muted">
          {item.evidence.map((e) => (
            <li key={e.id}>
              {L("Evidence", "प्रमाण")}: <SourceLink src={e} />
            </li>
          ))}
        </ul>
      )}
      {item.status === "open" ? (
        <div className="flex flex-col gap-2 border-t border-line pt-3">
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder={L("Note (optional): what the textbook says", "नोट (वैकल्पिक): पुस्तक क्या कहती है")} className="rounded-pill border border-line bg-surface px-4 py-2 text-sm" />
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold">{L("Your verdict", "आपका निर्णय")}:</span>
            {(["supported", "contradicted", "unverifiable"] as const).map((v) => (
              <button key={v} type="button" onClick={() => onResolve({ status: "reviewed", human_verdict: v, note })} className={`rounded-pill border px-3 py-1.5 text-sm font-semibold ${VERDICT_STYLE[v].cls}`}>
                {pick(language, VERDICT_STYLE[v].en, VERDICT_STYLE[v].hi)}
              </button>
            ))}
            <button type="button" onClick={() => onResolve({ status: "dismissed" })} className="rounded-pill border border-line px-3 py-1.5 text-sm font-semibold hover:border-danger hover:text-danger">
              {L("Dismiss", "हटाएँ")}
            </button>
          </div>
        </div>
      ) : (
        <p className="border-t border-line pt-3 text-sm">
          <span className="font-semibold">{item.status === "dismissed" ? L("Dismissed", "हटाया गया") : `${L("Your verdict", "आपका निर्णय")}: ${item.human_verdict ? pick(language, VERDICT_STYLE[item.human_verdict].en, VERDICT_STYLE[item.human_verdict].hi) : ""}`}</span>
          {item.note && <span className="text-muted"> — {item.note}</span>}
        </p>
      )}
    </article>
  );
}
