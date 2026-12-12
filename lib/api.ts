import type {
  Analysis, AnalysisSummary, ChatMessage, ClauseExplanation, Dashboard, DocumentDetail, DocumentSummary, Health, Lang, LegalAnswer,
} from "@/types/api";

import { supabaseBrowser } from "@/lib/supabase-browser";
import { BUCKET } from "@/lib/supabase-config";

/** Error with a message that is safe to show to the user. */
export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

const OFFLINE = "Cannot reach the server. Check your internet connection and try again.";

export async function toApiError(res: Response): Promise<ApiError> {
  try {
    const body = await res.json();
    if (body?.error?.message) return new ApiError(res.status, body.error.code ?? "error", body.error.message);
  } catch {
    /* not JSON */
  }
  return new ApiError(res.status, "http_error", `Request failed (${res.status}).`);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers: init?.body && !(init.body instanceof FormData) ? { "Content-Type": "application/json" } : undefined,
    });
  } catch {
    throw new ApiError(0, "offline", OFFLINE);
  }
  // Session ended: send the user to sign in again (a full page load, so the cookie state is fresh).
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  if (res.status === 401 && typeof window !== "undefined") window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
  if (!res.ok) throw await toApiError(res);
  return (res.status === 204 ? undefined : await res.json()) as T;
}

const post = <T>(path: string, body?: unknown) => request<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });

export const api = {
  health: () => request<Health>("/api/health"),
  dashboard: () => request<Dashboard>("/api/dashboard"),
  documents: () => request<DocumentSummary[]>("/api/documents"),
  document: (id: string) => request<DocumentDetail>(`/api/documents/${id}`),
  deleteDocument: (id: string) => request<void>(`/api/documents/${id}`, { method: "DELETE" }),
  analyze: (documentId: string) => post<Analysis>(`/api/documents/${documentId}/analyze`),
  analyses: (documentId?: string) => request<AnalysisSummary[]>(`/api/analyses${documentId ? `?document_id=${documentId}` : ""}`),
  analysis: (id: string) => request<Analysis>(`/api/analyses/${id}`),
  chatHistory: (documentId: string) => request<ChatMessage[]>(`/api/chat/document/${documentId}`),
  askDocument: (documentId: string, question: string, language: Lang) => post<ChatMessage[]>(`/api/chat/document/${documentId}`, { question, language }),
  askLegal: (question: string, language: Lang, jurisdiction: string) => post<LegalAnswer>("/api/chat/legal", { question, language, jurisdiction }),
  legalHistory: () => request<LegalAnswer[]>("/api/chat/legal"),
  explainClause: (text: string, language: Lang, documentId?: string) => post<ClauseExplanation>("/api/clauses/explain", { text, language, document_id: documentId }),
};

/** Upload straight from the browser to the user's private folder in Supabase Storage, then let the server read the text. */
export async function uploadDocument(file: File, onStage: (stage: "uploading" | "reading") => void): Promise<DocumentDetail> {
  const supabase = supabaseBrowser();
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new ApiError(401, "unauthorized", "Your session has ended. Please sign in again.");
  const ext = file.name.split(".").pop()!.toLowerCase();
  const path = `${data.user.id}/${crypto.randomUUID()}.${ext}`;
  onStage("uploading");
  const up = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type || undefined, upsert: false });
  if (up.error) throw new ApiError(400, "upload_failed", `Upload failed: ${up.error.message}`);
  onStage("reading");
  return post<DocumentDetail>("/api/documents", { storage_path: path, filename: file.name });
}

export function errorMessage(e: unknown): string {
  return e instanceof ApiError ? e.message : "Something went wrong. Please try again.";
}
