import type { SearchFilters, SearchHit } from "../lib/search/types";
import { generateKit } from "./generate";
import { search } from "../lib/search/hybrid";
import { addPairLanguage, chapterChunks, chaptersOf, retrieve, toSourceRef } from "./retrieve";
import { language2, preCheck, refusal } from "./router";
import { editionFor, uiFor } from "../lib/lang";
import { pick, taIf } from "../lib/ui-text";
import type { Kit } from "./schema";
import type { AgentRequest, AgentResponse, ClarifyResponse, KitResponse, Warning } from "./types";
import { understand } from "./understand";
import { REVIEW_CONFIDENCE, numberMismatch, verifyKit } from "./verify";

/** Regenerate once when more than this share of factual claims is unsupported. */
const MAX_UNSUPPORTED = 0.25;

function clarify(lang: "en" | "hi" | "ta", message: { en: string; hi: string; ta?: string }, options: ClarifyResponse["options"] = []): ClarifyResponse {
  return { kind: "clarify", message: pick(lang, message.en, message.hi, message.ta), options };
}

/**
 * Is a short question too ambiguous to answer without knowing the class or chapter?
 * One word ("Cell", "probability", "शक्ति") is ambiguous when it spans subjects or classes,
 * unless one chapter clearly dominates; two words only when no chapter has half the hits.
 */
export function isAmbiguous(
  termCount: number,
  constrained: boolean,
  hits: Pick<SearchHit, "book_code" | "pair_book_code" | "chapter" | "chapter_title" | "class" | "subject">[],
): boolean {
  if (constrained || termCount > 2 || hits.length === 0) return false;
  const chapters = chaptersOf(hits as SearchHit[]);
  if (chapters.length < 2) return false;
  const topShare = Math.max(...chapters.map((c) => c.count)) / hits.length;
  if (termCount === 1) {
    const spread = new Set(chapters.map((c) => c.subject)).size > 1 || new Set(chapters.map((c) => c.class)).size > 1;
    return (spread && topShare < 0.75) || (chapters.length >= 3 && topShare <= 0.5);
  }
  return topShare < 0.5;
}

function targetLanguages(lang: AgentRequest["language"], detected: "en" | "hi" | "ta"): ("en" | "hi" | "ta")[] {
  if (lang === "both") return ["en", "hi"];
  return [lang ?? detected];
}

export async function runAgent(req: AgentRequest): Promise<AgentResponse> {
  const t0 = Date.now();
  const u = understand(req.query);
  const detected = language2(u.language);
  // Messages (refusals, questions back) are in English or Hindi; Tamil requests get English messages.
  const msgLang = uiFor(req.language && req.language !== "both" ? req.language : detected);

  // 1. Safety, injection and scope rules.
  const pre = preCheck(req.query, msgLang);
  if (pre) return pre.response;

  // 2. Follow-ups build on the earlier kit.
  let query = req.query;
  let intent = u.intent;
  let base: SearchFilters = { ...(req.filters ?? {}) };
  let languages = targetLanguages(req.language, detected);
  if (u.followUp) {
    if (!req.previous) {
      return clarify(msgLang, {
        en: "Which topic should I build on? Ask about a topic or chapter first, then I can make it simpler, shorter or add more.",
        hi: "किस विषय पर आगे बढ़ूँ? पहले कोई विषय या अध्याय पूछिए, फिर मैं उसे सरल, छोटा कर सकता हूँ या और जोड़ सकता हूँ।",
      });
    }
    const prev = req.previous;
    query = `${prev.topic} ${req.query}`;
    if (u.intent === "explain" || u.followUp !== "add") intent = prev.intent;
    if (prev.chapters[0]) base = { ...base, book_codes: [prev.chapters[0].book_code], chapter: prev.chapters[0].chapter };
    if (u.followUp === "language") {
      const wantsHi = /hindi|हिंदी|हिन्दी/i.test(req.query);
      const wantsEn = /english|अंग्रेज़ी|अंग्रेजी/i.test(req.query);
      const also = /\balso\b|भी|bhi/i.test(req.query);
      const wantsTa = /tamil|தமிழ்/i.test(req.query);
      const target: "en" | "hi" | "ta" = wantsTa ? "ta" : wantsHi ? "hi" : wantsEn ? "en" : prev.language === "en" ? "hi" : "en";
      languages = also ? ["en", "hi"] : [target];
    } else if (!req.language) {
      languages = [prev.language];
    }
  }

  // 3. Questions with nothing to search for.
  if (u.terms.length === 0 && !u.followUp) {
    return clarify(msgLang, {
      en: "What topic would you like to teach? Name a topic or chapter, for example \"Ohm's law\" or \"Nationalism in India\".",
      hi: "आप कौन-सा विषय पढ़ाना चाहते हैं? कोई विषय या अध्याय बताइए, जैसे \"ओम का नियम\" या \"भारत में राष्ट्रवाद\"।",
    });
  }
  const constrained = Boolean(base.classes?.length || base.subjects?.length || base.book_codes?.length || u.hints.classes.length || u.hints.subjects.length);
  if (u.hints.chapter != null && !u.hints.subjects.length && !base.subjects?.length && !base.book_codes?.length) {
    return clarify(msgLang, {
      en: `Which class and subject is chapter ${u.hints.chapter} from?`, ta: `அத்தியாயம் ${u.hints.chapter} எந்த வகுப்பு, எந்தப் பாடத்தைச் சேர்ந்தது?`,
      hi: `अध्याय ${u.hints.chapter} किस कक्षा और विषय का है?`,
    });
  }

  // 4. Search.
  const retrieved = await retrieve(query, u, base, 8);
  if (retrieved.hits.length === 0) return refusal("not_in_books", msgLang);

  // 5. Short questions that match several unrelated chapters: ask which one.
  //    Judge on a wider pool than the top 8, which can be dominated by one chapter that repeats the word.
  const pool = !u.followUp && !constrained && u.terms.length === 1 ? await search(query, { filters: retrieved.filters, limit: 30 }) : retrieved.hits;
  if (!u.followUp && isAmbiguous(u.terms.length, constrained, pool)) {
    const options = chaptersOf(pool)
      .sort((a, b) => b.count - a.count)
      .slice(0, 4)
      .map((c) => ({
        label: `Class ${c.class} · ${c.subject} · ${c.title}`,
        filters: { classes: [c.class], subjects: [c.subject], book_codes: [c.book_code], chapter: c.chapter },
        query: req.query,
      }));
    return clarify(
      msgLang,
      { en: `"${req.query}" comes up in more than one chapter. Which one do you mean?`, ta: `"${req.query}" ஒன்றுக்கு மேற்பட்ட அத்தியாயங்களில் வருகிறது. எதைக் குறிப்பிடுகிறீர்கள்?`, hi: `"${req.query}" कई अध्यायों में आता है। आप किस अध्याय की बात कर रहे हैं?` },
      options,
    );
  }

  // 6. Generate (one kit per language), verify, and regenerate once if needed.
  const top = retrieved.hits.find((h) => h.chapter != null) ?? retrieved.hits[0];
  const classLevel = top.class;
  const requestedClass = u.requestedClass && u.requestedClass !== classLevel ? u.requestedClass : null;
  const warnings: Warning[] = [];
  let modelUsed = "";
  let regenerated = false;
  const kits: KitResponse["kits"] = {};
  const grounding: KitResponse["meta"]["grounding"] = {};
  const review: NonNullable<KitResponse["meta"]["review"]> = [];
  const usedSources = new Map<string, SearchHit>();

  await Promise.all(
    languages.map(async (lang) => {
      const sources = await addPairLanguage(retrieved.hits, editionFor(lang));
      sources.forEach((s) => usedSources.set(s.id, s));
      const input = { query: req.query, intent, language: lang, classLevel, requestedClass, followUp: u.followUp, previousTopic: req.previous?.topic, sources };
      let gen = await generateKit(input);
      let check = await verifyKit(gen.kit, sources);
      if (check.unsupportedRatio > MAX_UNSUPPORTED && gen.kit.in_syllabus) {
        regenerated = true;
        const feedback = check.unsupported.slice(0, 8).map((x) => `"${x.claim.text.slice(0, 160)}" — ${x.reason}`);
        gen = await generateKit({ ...input, feedback });
        check = await verifyKit(gen.kit, sources);
      }
      kits[lang] = gen.kit;
      modelUsed = gen.model;
      for (const c of check.checks) {
        if (c.verdict === "unverifiable" || c.confidence < REVIEW_CONFIDENCE) review.push({ claim: c.claim.text, verdict: c.verdict, confidence: c.confidence, reason: c.reason });
      }
      grounding[lang] = {
        claims: check.claims.length,
        unsupported: check.skipped ? null : check.unsupported.length,
        contradicted: check.skipped ? null : check.checks.filter((c) => c.verdict === "contradicted").length,
        uncertain: check.skipped ? null : check.checks.filter((c) => c.confidence < REVIEW_CONFIDENCE).length,
      };
      // A fallback model is a normal path, not a problem for the teacher: the kit footer names the model.
      if (check.badIds.length) warnings.push({ code: "bad_source_ids", message: taIf(lang, "Some citations pointed to sources that were not retrieved and were removed."), details: check.badIds });
      if (check.unsupported.length) {
        warnings.push({
          code: check.unsupportedRatio > MAX_UNSUPPORTED ? "partial" : "unsupported_claims",
          message:
            pick(
              lang,
              `${check.unsupported.length} statement(s) are not fully supported by the textbook sources. Check them before using in class.`,
              `${check.unsupported.length} कथन पुस्तक के स्रोतों से पूरी तरह समर्थित नहीं हैं। कक्षा में उपयोग से पहले इन्हें जाँच लें।`,
              `${check.unsupported.length} கூற்றுகள் நூலின் ஆதாரங்களால் முழுமையாக உறுதிப்படுத்தப்படவில்லை. வகுப்பில் பயன்படுத்தும் முன் சரிபாருங்கள்.`,
            ),
          details: check.unsupported.map((x) => `[${lang}] ${x.verdict ?? "unverifiable"}${x.confidence != null ? ` (${Math.round(x.confidence * 100)}% sure)` : ""}: ${x.claim.text.slice(0, 200)} — ${x.reason}`),
        });
      }
      if (check.skipped) warnings.push({ code: "partial", message: taIf(lang, "The grounding check could not run (busy or quota), so this kit was not fully checked.") });
      if (lang === "ta") {
        warnings.push({ code: "translated_from_english", message: "இந்த நூலுக்கு NCERT தமிழ்ப் பதிப்பு இல்லை. எனவே இந்தத் தொகுப்பு ஆங்கிலப் பதிப்பின் பக்கங்களிலிருந்து தமிழில் எழுதப்பட்டு, அவற்றுடன் சரிபார்க்கப்பட்டது. தமிழ்ச் சொற்களை உங்கள் மாநிலப் பாடநூலுடன் ஒப்பிட்டுப் பாருங்கள்." });
      }
      if (lang === "hi" && !sources.some((s) => s.medium === "hi")) {
        warnings.push({ code: "translated_from_english", message: "इस विषय की हिंदी माध्यम पुस्तक उपलब्ध नहीं है; यह सामग्री अंग्रेज़ी पुस्तक के आधार पर हिंदी में लिखी गई है।" });
      }
    }),
  );

  // 7. If the model found the sources do not cover the topic, say so instead of showing a thin kit.
  const allKits = Object.values(kits) as Kit[];
  if (allKits.length && allKits.every((k) => !k.in_syllabus)) return refusal("not_in_books", msgLang);

  if (kits.en && kits.hi) {
    const diff = numberMismatch(kits.en, kits.hi);
    if (diff.length) warnings.push({ code: "number_mismatch", message: "The English and Hindi kits use different numbers in places. Check them.", details: diff });
  }

  // Sources: the ones the kits cite, in retrieval order, then the rest of the top hits.
  const cited = new Set(allKits.flatMap((k) => JSON.stringify(k).match(/"[a-z]{4,5}\d-[a-z0-9-]+-\d{3}"/g) ?? []).map((s) => s.slice(1, -1)));
  const ordered = [...usedSources.values()].sort((a, b) => Number(cited.has(b.id)) - Number(cited.has(a.id)));
  const sources = ordered.filter((s) => cited.has(s.id)).map(toSourceRef);
  if (sources.some((s) => s.quality !== "ok")) {
    warnings.push({ code: "ocr_source", message: taIf(languages.includes("ta") ? "ta" : "en", "Some sources were read from scanned pages (OCR) and may contain recognition errors.") });
  }

  return {
    kind: "kit",
    intent,
    kits,
    sources: sources.length ? sources : ordered.slice(0, 5).map(toSourceRef),
    warnings,
    meta: { model: modelUsed, ms: Date.now() - t0, retrieval: retrieved.mode, regenerated, grounding, review },
  };
}

export { chapterChunks };
