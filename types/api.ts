// Shapes returned by the app/api routes (lib/server). Keep in sync when the API changes.
export type Lang = "en" | "ur";
export type RiskLevel = "HIGH" | "MEDIUM" | "LOW" | "NEEDS_REVIEW";
export type Importance = "HIGH" | "MEDIUM" | "LOW";

export interface Bilingual {
  en: string;
  ur: string;
}

export interface DocumentSummary {
  id: string;
  filename: string;
  file_type: "pdf" | "docx" | "image";
  file_size: number;
  page_count: number;
  upload_date: string;
  processing_status: "extracted" | "no_text" | "analyzed";
  text_chars: number;
  analysis_count: number;
  latest_analysis_id: string | null;
}

export interface DocumentDetail extends DocumentSummary {
  pages: { page: number; text: string }[];
  warning: string | null;
}

export interface Party {
  name: string;
  role: string;
}

export interface Clause {
  clause_name: string;
  category: string;
  original_text: string;
  explanation: Bilingual;
  importance: Importance;
  page: number | null;
  verified_in_document: boolean;
}

export interface Risk {
  title: string;
  level: RiskLevel;
  original_text: string;
  explanation: Bilingual;
  why_it_matters: Bilingual;
  consequence: Bilingual;
  lawyer_question: Bilingual;
  page: number | null;
  verified_in_document: boolean;
}

export interface Obligation {
  party: string;
  description: Bilingual;
  deadline: string;
  condition: string;
  consequence_of_non_compliance: Bilingual;
  page: number | null;
}

export interface ImportantDate {
  label: Bilingual;
  date_text: string;
  date_iso: string | null;
  kind: "start" | "end" | "renewal" | "payment" | "notice" | "deadline" | "other";
  needs_review: boolean;
  note: Bilingual;
  page: number | null;
}

export interface AnalysisResult {
  overview: {
    document_type: string;
    title: string;
    purpose: Bilingual;
    parties: Party[];
    main_subject: string;
    summary: Bilingual;
  };
  clauses: Clause[];
  risks: Risk[];
  obligations: Obligation[];
  important_dates: ImportantDate[];
  lawyer_questions: { question: Bilingual; related_to: string }[];
  assessment: {
    summary: Bilingual;
    main_concerns: Bilingual[];
    important_obligations: Bilingual[];
    clauses_needing_attention: string[];
    next_steps: Bilingual[];
  };
  processing_notes: string[];
}

export interface AnalysisSummary {
  id: string;
  document_id: string;
  document_name: string;
  document_type: string;
  summary: string;
  status: string;
  model: string;
  created_at: string;
  risk_counts: Record<RiskLevel, number>;
}

export interface Analysis extends AnalysisSummary {
  result: AnalysisResult;
}

export interface Dashboard {
  total_documents: number;
  analyzed_documents: number;
  total_analyses: number;
  total_chat_messages: number;
  recent_documents: DocumentSummary[];
  recent_analyses: AnalysisSummary[];
  supported_formats: string[];
  max_upload_size_mb: number;
  ai_used_today: number;
  daily_ai_limit: number;
}

export interface DocumentFact {
  statement: string;
  quote: string;
  page: number | null;
  clause: string;
  verified_in_document: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  message: string;
  response_language: Lang;
  created_at: string;
  details: {
    answer: string;
    answer_found_in_document: boolean;
    document_facts: DocumentFact[];
    general_explanation: string;
    suggest_lawyer: boolean;
  } | null;
}

export interface LegalAnswer {
  id: string;
  question: string;
  created_at: string;
  result: {
    answer: string;
    jurisdiction: string;
    jurisdiction_note: string;
    laws_mentioned: { name: string; note: string }[];
    cannot_verify: string[];
    when_to_see_lawyer: string;
  };
  official_sources: { name: string; url: string }[];
  disclaimer: string;
}

export interface ClauseExplanation {
  plain_explanation: string;
  key_points: string[];
  watch_out_for: string[];
}

export interface Health {
  status: string;
  ai_configured: boolean;
  db_configured: boolean;
  model: string;
  vision_model: string;
  max_upload_size_mb: number;
  daily_ai_limit: number;
}
