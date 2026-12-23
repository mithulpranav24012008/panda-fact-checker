import type { Kit } from "./schema";
import type { SearchFilters } from "../lib/search/types";

export type OutputLanguage = "en" | "hi" | "ta" | "both";
export type InputLanguage = "en" | "hi" | "ta" | "hinglish";

export type Intent =
  | "explain"
  | "definition"
  | "compare"
  | "process"
  | "numerical"
  | "example"
  | "story"
  | "mnemonic"
  | "activity"
  | "exam"
  | "lesson_plan"
  | "summary"
  | "diagram"
  | "links";

export type FollowUp = "simpler" | "another" | "language" | "shorter" | "add" | null;

/** What the teacher's earlier kit was about, so follow-ups ("make it simpler") keep the same chapter. */
export interface PreviousTurn {
  query: string;
  topic: string;
  language: "en" | "hi" | "ta";
  intent: Intent;
  /** Chapters the earlier kit was grounded in. */
  chapters: { book_code: string; chapter: number }[];
}

export interface AgentRequest {
  query: string;
  /** Teacher's picks in the UI. */
  filters?: SearchFilters;
  language?: OutputLanguage;
  previous?: PreviousTurn;
}

export interface SourceRef {
  id: string;
  book_code: string;
  book_title: string;
  class: number;
  subject: string;
  medium: "en" | "hi" | "sa" | "ur" | "fr";
  chapter: number | null;
  chapter_title: string;
  section: string | null;
  pages: string;
  source_url: string;
  quality: string;
}

export interface Warning {
  code: "unsupported_claims" | "bad_source_ids" | "number_mismatch" | "partial" | "fallback_model" | "translated_from_english" | "ocr_source";
  message: string;
  details?: string[];
}

export interface KitResponse {
  kind: "kit";
  intent: Intent;
  kits: Partial<Record<"en" | "hi" | "ta", Kit>>;
  sources: SourceRef[];
  warnings: Warning[];
  meta: {
    model: string;
    ms: number;
    retrieval: string;
    regenerated: boolean;
    /**
     * Per language: factual claims checked, how many were not supported (contradicted or unverifiable),
     * how many the sources contradict, and how many verdicts were uncertain (null when the check could not run).
     */
    grounding: Partial<Record<"en" | "hi" | "ta", { claims: number; unsupported: number | null; contradicted?: number | null; uncertain?: number | null }>>;
    /** Claims a person should check: unverifiable, or a verdict below the confidence threshold. */
    review?: { claim: string; verdict: "supported" | "contradicted" | "unverifiable"; confidence: number; reason: string }[];
  };
}

export interface ClarifyResponse {
  kind: "clarify";
  message: string;
  options: { label: string; filters: SearchFilters; query?: string }[];
}

export interface RefusalResponse {
  kind: "refusal";
  reason: "out_of_scope" | "not_in_books" | "unsafe" | "injection";
  message: string;
  suggestion?: string;
}

export type AgentResponse = KitResponse | ClarifyResponse | RefusalResponse;
