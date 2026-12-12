/** Server settings, read from environment variables (.env.local locally, Project Settings → Environment Variables on Vercel). */
const int = (v: string | undefined, d: number) => {
  const n = Number.parseInt(v ?? "", 10);
  return Number.isFinite(n) && n > 0 ? n : d;
};

export function settings() {
  const e = process.env;
  return {
    groqApiKey: (e.GROQ_API_KEY ?? "").trim(),
    groqBaseUrl: (e.GROQ_BASE_URL || "https://api.groq.com/openai/v1").replace(/\/$/, ""),
    // Defaults checked against console.groq.com/docs/models in Dec 2026. Change them in env if Groq retires a model.
    textModel: e.TEXT_MODEL || "openai/gpt-oss-120b",
    visionModel: e.VISION_MODEL || "qwen/qwen3.8-27b",
    // Free tier allows about 8K tokens per minute, so each request must stay small.
    chunkChars: int(e.CHUNK_CHARS, 6000),
    maxChunks: int(e.MAX_CHUNKS, 6),
    maxOutputTokens: int(e.MAX_OUTPUT_TOKENS, 4096),
    dailyAiLimit: int(e.DAILY_AI_LIMIT, 40),
    maxUploadMb: 10,
    maxPages: 60,
  };
}

export const aiConfigured = () => settings().groqApiKey.length > 0;
