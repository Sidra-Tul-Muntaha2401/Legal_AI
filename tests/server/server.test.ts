// @vitest-environment node
/** Server logic with the Groq API mocked (no network, no API key needed). */
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AnalysisResult, ChunkFindings, LegalQuestionRequest } from "@/lib/schemas";
import { runAnalysis } from "@/lib/server/analysis";
import { AppError, errorResponse } from "@/lib/server/errors";
import { detectType, extractDocx, extractPdf } from "@/lib/server/extract";
import { aiJson, ocrImage, parseJson, timing } from "@/lib/server/groq";
import { chunkPages, normalizeDoc, quoteInText, relevantPages } from "@/lib/server/text";

const sample = (name: string) => new Uint8Array(readFileSync(`samples/${name}`));
const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
const completion = (content: unknown, finish = "stop") =>
  json({ choices: [{ message: { content: typeof content === "string" ? content : JSON.stringify(content) }, finish_reason: finish }] });

const bi = (en: string) => ({ en, ur: "اردو" });
const ANALYSIS = {
  overview: { document_type: "Rental agreement", title: "Tenancy", purpose: bi("Renting"), parties: [{ name: "Ahmed", role: "Landlord" }], main_subject: "House", summary: bi("A rental.") },
  clauses: [
    { clause_name: "Rent", category: "payment", original_text: "The monthly rent is PKR 50,000", explanation: bi("Pay rent"), importance: "high", page: "1" },
    { clause_name: "Made up", original_text: "This sentence is not in the document at all", explanation: bi("x"), importance: "LOW", page: 99 },
  ],
  risks: [{ title: "Deposit", level: "needs review", original_text: "", explanation: bi("a"), why_it_matters: bi("b"), consequence: bi("c"), lawyer_question: bi("d") }],
  obligations: [],
  important_dates: [{ label: bi("Start"), date_text: "1 January 2027", date_iso: "2027-01-01", kind: "START", needs_review: false, note: bi("") }],
  lawyer_questions: [{ question: bi("Can rent rise?"), related_to: "Rent" }],
  assessment: { summary: bi("ok"), main_concerns: [], important_obligations: [], clauses_needing_attention: [], next_steps: [] },
};

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  process.env.GROQ_API_KEY = "test-key";
  process.env.CHUNK_CHARS = "6000";
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  timing.sleep = vi.fn(async () => {});
});
afterEach(() => {
  vi.unstubAllGlobals();
  delete process.env.GROQ_API_KEY;
});

describe("text extraction", () => {
  it("reads an English PDF page by page", async () => {
    const pages = await extractPdf(sample("employment-contract-en.pdf"), 60);
    expect(pages.length).toBeGreaterThan(0);
    expect(pages.join(" ")).toMatch(/employ/i);
  });
  it("finds no text in a scanned PDF", async () => {
    const pages = await extractPdf(sample("scanned-notice-no-text.pdf"), 60);
    expect(pages.join("").trim().length).toBeLessThan(20);
  });
  it("reads English and Urdu DOCX", async () => {
    expect((await extractDocx(sample("rental-agreement-en.docx"))).join(" ")).toMatch(/rent/i);
    expect((await extractDocx(sample("service-agreement-ur.docx"))).join(" ")).toMatch(/[؀-ۿ]/);
  });
  it("checks file content, not only the extension", () => {
    expect(detectType(sample("employment-contract-en.pdf"), "a.pdf")).toBe("pdf");
    expect(detectType(sample("rental-agreement-en.docx"), "a.docx")).toBe("docx");
    expect(detectType(sample("court-notice-ur.png"), "notice.PNG")).toBe("image");
    expect(() => detectType(sample("rental-agreement-en.docx"), "renamed.pdf")).toThrow(/does not look like/);
    expect(() => detectType(new Uint8Array([1, 2, 3]), "x.exe")).toThrow(/Only PDF, DOCX, JPG and PNG/);
  });
  it("rejects a corrupted PDF and too many pages", async () => {
    await expect(extractPdf(new TextEncoder().encode("%PDF-1.7 broken"), 60)).rejects.toThrow(/could not be opened/);
    await expect(extractPdf(sample("employment-contract-en.pdf"), 0)).rejects.toThrow(/limit is 0 pages/);
  });
});

describe("schema validation", () => {
  it("normalises AI output (levels, pages, dates) and marks nothing as verified", () => {
    const r = AnalysisResult.parse(ANALYSIS);
    expect(r.clauses[0].importance).toBe("HIGH");
    expect(r.clauses[0].page).toBe(1);
    expect(r.clauses[0].verified_in_document).toBe(false);
    expect(r.risks[0].level).toBe("NEEDS_REVIEW");
    expect(r.important_dates[0].kind).toBe("start");
  });
  it("rejects output without the required overview", () => {
    expect(AnalysisResult.safeParse({ clauses: [] }).success).toBe(false);
    expect(ChunkFindings.parse({}).clauses).toEqual([]);
  });
  it("validates request bodies", () => {
    expect(LegalQuestionRequest.safeParse({ question: " " }).success).toBe(false);
    expect(LegalQuestionRequest.parse({ question: "Can my landlord evict me?" }).jurisdiction).toBe("auto");
  });
  it("parses JSON wrapped in a code fence or text", () => {
    expect(parseJson('Here:\n```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(parseJson('note {"a":2} end')).toEqual({ a: 2 });
    expect(() => parseJson("no json")).toThrow();
  });
});

describe("text helpers", () => {
  it("chunks pages and splits a huge page", () => {
    expect(chunkPages(["a".repeat(10), "b".repeat(10), "c".repeat(10)], 25)).toEqual([
      [1, ["a".repeat(10), "b".repeat(10)]],
      [3, ["c".repeat(10)]],
    ]);
    expect(chunkPages(["x".repeat(50)], 20).map(([p, c]) => [p, c[0].length])).toEqual([[1, 20], [1, 20], [1, 10]]);
  });
  it("matches quotes despite spacing and '...' shortening", () => {
    const doc = normalizeDoc(["The monthly  rent is\nPKR 50,000 payable on the 5th."]);
    expect(quoteInText("the monthly rent is PKR 50,000 ... payable on the 5th", doc)).toBe(true);
    expect(quoteInText("the yearly rent is PKR 90,000", doc)).toBe(false);
  });
  it("picks pages relevant to a question", () => {
    expect(relevantPages(["title page", "salary is paid monthly", "termination notice"], "When is salary paid?", 40)).toEqual([0, 1]);
  });
});

describe("Groq client (mocked)", () => {
  it("sends a JSON-mode request with the key and model", async () => {
    fetchMock.mockResolvedValueOnce(completion({ answer: "Yes", answer_found_in_document: true }));
    const { DocumentAnswer } = await import("@/lib/schemas");
    const a = await aiJson("sys", "q", DocumentAnswer);
    expect(a.answer).toBe("Yes");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect(init.headers.Authorization).toBe("Bearer test-key");
    const body = JSON.parse(init.body);
    expect(body.model).toBe("openai/gpt-oss-120b");
    expect(body.response_format).toEqual({ type: "json_object" });
    expect(body.reasoning_effort).toBe("low");
  });
  it("repairs invalid JSON once, then gives up without inventing a result", async () => {
    const { DocumentAnswer } = await import("@/lib/schemas");
    fetchMock.mockResolvedValueOnce(completion("not json")).mockResolvedValueOnce(completion({ answer: "Fixed", answer_found_in_document: false }));
    expect((await aiJson("s", "u", DocumentAnswer)).answer).toBe("Fixed");
    fetchMock.mockResolvedValueOnce(completion("{}")).mockResolvedValueOnce(completion("{}"));
    await expect(aiJson("s", "u", DocumentAnswer)).rejects.toMatchObject({ code: "ai_invalid_output" });
  });
  it("waits and retries on a short 429, and gives a friendly message on a long one", async () => {
    const { DocumentAnswer } = await import("@/lib/schemas");
    fetchMock
      .mockResolvedValueOnce(json({ error: { message: "Rate limit reached" } }, 429, { "retry-after": "7" }))
      .mockResolvedValueOnce(completion({ answer: "ok", answer_found_in_document: true }));
    expect((await aiJson("s", "u", DocumentAnswer)).answer).toBe("ok");
    expect(timing.sleep).toHaveBeenCalledWith(7000);

    fetchMock.mockResolvedValueOnce(json({ error: { message: "Rate limit reached for tokens per day" } }, 429, { "retry-after": "3600" }));
    const e = await aiJson("s", "u", DocumentAnswer).catch((x) => x);
    expect(e).toBeInstanceOf(AppError);
    expect(e.status).toBe(429);
    expect(e.message).toMatch(/try again in a minute/);
  });
  it("maps auth, request-too-large and missing-key errors", async () => {
    const { DocumentAnswer } = await import("@/lib/schemas");
    fetchMock.mockResolvedValueOnce(json({ error: { message: "Invalid API Key" } }, 401));
    await expect(aiJson("s", "u", DocumentAnswer)).rejects.toMatchObject({ code: "ai_auth_failed" });
    fetchMock.mockResolvedValueOnce(json({ error: { message: "Request too large for model" } }, 413));
    await expect(aiJson("s", "u", DocumentAnswer)).rejects.toMatchObject({ code: "ai_request_too_large" });
    delete process.env.GROQ_API_KEY;
    await expect(aiJson("s", "u", DocumentAnswer)).rejects.toMatchObject({ code: "ai_not_configured" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
  it("reads an image with the vision model", async () => {
    fetchMock.mockResolvedValueOnce(completion("عدالت کا نوٹس"));
    expect(await ocrImage("https://example.com/x.png")).toBe("عدالت کا نوٹس");
    const body = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(body.model).toBe("qwen/qwen3.8-27b");
    expect(body.messages[0].content[1]).toEqual({ type: "image_url", image_url: { url: "https://example.com/x.png" } });
    fetchMock.mockResolvedValueOnce(completion("NO_TEXT"));
    expect(await ocrImage("data:image/png;base64,AA")).toBe("");
  });
  it("turns errors into safe JSON responses", async () => {
    const res = errorResponse(new AppError(429, "ai_rate_limited", "wait"));
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: { code: "ai_rate_limited", message: "wait" } });
    vi.spyOn(console, "error").mockImplementation(() => {});
    const crash = errorResponse(new Error("secret stack"));
    expect(crash.status).toBe(500);
    expect(JSON.stringify(await crash.json())).not.toContain("secret");
  });
});

describe("analysis (Groq mocked)", () => {
  it("analyses a short document and checks quotes against the text", async () => {
    fetchMock.mockResolvedValueOnce(completion(ANALYSIS));
    const r = await runAnalysis(["The monthly rent is PKR 50,000 payable in advance."]);
    expect(r.clauses[0].verified_in_document).toBe(true);
    expect(r.clauses[1].verified_in_document).toBe(false);
    expect(r.clauses[1].page).toBeNull(); // page 99 does not exist
    expect(r.processing_notes.join(" ")).toMatch(/1 quoted passage/);
  });
  it("analyses a long document in parts and combines them", async () => {
    process.env.CHUNK_CHARS = "100";
    const part = { ...ANALYSIS, part_summary: "part" };
    fetchMock
      .mockResolvedValueOnce(completion(part))
      .mockResolvedValueOnce(completion(part))
      .mockResolvedValueOnce(completion({ overview: ANALYSIS.overview, assessment: ANALYSIS.assessment }));
    const r = await runAnalysis(["The monthly rent is PKR 50,000. " + "a".repeat(60), "b".repeat(90)]);
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(r.clauses).toHaveLength(4);
    expect(r.lawyer_questions).toHaveLength(1); // duplicates removed
    expect(r.processing_notes[0]).toMatch(/2 parts/);
  });
  it("refuses documents that are too long for the free plan without calling the AI", async () => {
    process.env.CHUNK_CHARS = "10";
    await expect(runAnalysis(Array(10).fill("x".repeat(10)))).rejects.toMatchObject({ code: "document_too_long" });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
