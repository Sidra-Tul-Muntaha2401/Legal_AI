/** The only place that talks to the AI provider: Groq's OpenAI-compatible Chat Completions API (console.groq.com). */
import type { z } from "zod";

import { aiConfigured, settings } from "./config";
import { AppError } from "./errors";

type Message = { role: "system" | "user" | "assistant"; content: string | unknown[] };

// Tests replace sleep so retries do not really wait.
export const timing = { sleep: (ms: number) => new Promise((r) => setTimeout(r, ms)) };

const NOT_CONFIGURED =
  "The AI is not configured. Add your Groq API key as GROQ_API_KEY in .env.local (or in Vercel environment variables) and restart. See README: 'Get a free Groq API key'.";
const RATE_LIMITED = "The free Groq AI limit was reached for the moment. Please try again in a minute.";
const MAX_WAIT_SECONDS = 40;

async function errorText(r: Response): Promise<string> {
  const t = await r.text().catch(() => "");
  try {
    const body = JSON.parse(t);
    return String(body?.error?.message ?? t);
  } catch {
    return t.slice(0, 500);
  }
}

async function post(payload: Record<string, unknown>): Promise<{ content: string; finish: string }> {
  if (!aiConfigured()) throw new AppError(503, "ai_not_configured", NOT_CONFIGURED);
  const s = settings();
  let body = payload;
  for (let attempt = 0; attempt < 4; attempt++) {
    let r: Response;
    try {
      r = await fetch(`${s.groqBaseUrl}/chat/completions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${s.groqApiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(120_000),
      });
    } catch (e) {
      if (e instanceof Error && e.name === "TimeoutError") throw new AppError(504, "ai_timeout", "The AI took too long to respond. Please try again.");
      throw new AppError(502, "ai_unreachable", "Could not reach the Groq API. Check your internet connection.");
    }
    if (r.ok) {
      const data = await r.json().catch(() => null);
      const choice = data?.choices?.[0];
      if (!choice?.message) throw new AppError(502, "ai_bad_response", "The AI service returned an unexpected response.");
      return { content: choice.message.content ?? "", finish: choice.finish_reason ?? "" };
    }
    const detail = await errorText(r);
    console.warn(`Groq API error status=${r.status} detail=${detail.slice(0, 300)}`);
    if (r.status === 401 || r.status === 403) throw new AppError(502, "ai_auth_failed", "Groq rejected the API key. Check GROQ_API_KEY.");
    if (r.status === 413 || /request too large|reduce your message size/i.test(detail)) {
      throw new AppError(413, "ai_request_too_large", "This document part is too large for the free Groq plan. Try a shorter document, or lower CHUNK_CHARS in the settings.");
    }
    if (r.status === 404 || (r.status === 400 && /model/i.test(detail) && /not exist|decommission|not found|not supported/i.test(detail))) {
      throw new AppError(502, "ai_model_error", `Groq did not accept the model '${String(body.model)}'. Set TEXT_MODEL / VISION_MODEL to a model listed at console.groq.com/docs/models.`);
    }
    if (r.status === 400 && "reasoning_effort" in body && /reasoning/i.test(detail)) {
      body = { ...body };
      delete body.reasoning_effort;
      continue;
    }
    if (r.status === 400 && /json_validate_failed|failed to generate json/i.test(detail)) {
      return { content: "", finish: "invalid_json" }; // let the caller run its repair round
    }
    if (r.status === 429) {
      const wait = Number.parseFloat(r.headers.get("retry-after") ?? "") || 10;
      if (wait > MAX_WAIT_SECONDS || attempt === 3) throw new AppError(429, "ai_rate_limited", RATE_LIMITED);
      await timing.sleep(wait * 1000);
      continue;
    }
    if (r.status >= 500) {
      if (attempt === 3) throw new AppError(502, "ai_provider_error", "The Groq API had a temporary problem. Please try again.");
      await timing.sleep(1500 * (attempt + 1));
      continue;
    }
    throw new AppError(502, "ai_request_failed", `The Groq API refused the request (${r.status}): ${detail.slice(0, 200)}`);
  }
  throw new AppError(429, "ai_rate_limited", RATE_LIMITED);
}

export function parseJson(content: string): unknown {
  let text = content.trim();
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) text = fence[1].trim();
  if (!text.startsWith("{")) {
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end <= start) throw new Error("no JSON object found in the reply");
    text = text.slice(start, end + 1);
  }
  const obj = JSON.parse(text);
  if (typeof obj !== "object" || obj === null || Array.isArray(obj)) throw new Error("expected a JSON object");
  return obj;
}

function textPayload(messages: Message[], json: boolean) {
  const s = settings();
  return {
    model: s.textModel,
    messages,
    temperature: 0.2,
    max_completion_tokens: s.maxOutputTokens,
    ...(json ? { response_format: { type: "json_object" } } : {}),
    // gpt-oss models "think" first; those tokens count against the free per-minute limit, so keep it short.
    ...(s.textModel.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {}),
  };
}

/** Ask for JSON and validate it. One repair round if the JSON is broken or does not match the schema; never returns unvalidated data. */
export async function aiJson<S extends z.ZodType>(system: string, user: string, schema: S, history: Message[] = []): Promise<z.infer<S>> {
  const messages: Message[] = [{ role: "system", content: system }, ...history, { role: "user", content: user }];
  let res = await post(textPayload(messages, true));
  for (let attempt = 0; attempt < 2; attempt++) {
    if (res.finish === "length") throw new AppError(502, "ai_truncated", "The AI answer was cut off because it was too long. Try a shorter document.");
    let problem: string;
    try {
      const parsed = schema.safeParse(parseJson(res.content));
      if (parsed.success) return parsed.data;
      problem = parsed.error.issues.slice(0, 5).map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    } catch (e) {
      problem = e instanceof Error ? e.message : "invalid JSON";
    }
    console.warn(`AI JSON invalid (attempt ${attempt + 1}): ${problem.slice(0, 300)}`);
    if (attempt === 1) break;
    messages.push(
      { role: "assistant", content: res.content.slice(0, 20000) || "(empty)" },
      { role: "user", content: `Your reply was not valid JSON in the required format. Problem: ${problem.slice(0, 1500)}\nReturn the corrected JSON object only, with the same content.` },
    );
    res = await post(textPayload(messages, true));
  }
  throw new AppError(502, "ai_invalid_output", "The AI returned a result in the wrong format twice, so nothing was saved. Please try again.");
}

const OCR_PROMPT =
  "Transcribe ALL text in this image exactly as written, in its original language and script (Urdu stays in Urdu script, English in English). " +
  "Keep line breaks and the reading order. Do not translate, summarise or explain. If a word is unreadable write [unclear]. " +
  "If there is no readable text, reply with exactly: NO_TEXT";

/** Read the text in an image with a Groq vision model. imageUrl may be an https URL (max 20 MB) or a data: URL. */
export async function ocrImage(imageUrl: string): Promise<string> {
  const s = settings();
  const res = await post({
    model: s.visionModel,
    temperature: 0,
    max_completion_tokens: s.maxOutputTokens,
    messages: [{ role: "user", content: [{ type: "text", text: OCR_PROMPT }, { type: "image_url", image_url: { url: imageUrl } }] }],
  });
  const text = res.content.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
  return text === "NO_TEXT" ? "" : text;
}
