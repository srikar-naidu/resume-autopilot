/**
 * Groq client — https://api.groq.com/openai/v1
 *
 * Groq exposes an OpenAI-compatible Chat Completions API, so this is a thin,
 * typed wrapper (no extra SDK dependency). Configure with:
 *   GROQ_API_KEY  (required to enable AI)
 *   GROQ_MODEL    (default: openai/gpt-oss-120b)
 *   GROQ_BASE_URL (default: https://api.groq.com/openai/v1)
 */

export const GROQ_BASE_URL = process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1";
export const GROQ_DEFAULT_MODEL = "openai/gpt-oss-120b";

export type GroqMessage = { role: "system" | "user" | "assistant"; content: string };

export function isGroqConfigured(): boolean {
  return Boolean(process.env.GROQ_API_KEY);
}

export function groqModel(): string {
  return process.env.GROQ_MODEL || GROQ_DEFAULT_MODEL;
}

/**
 * Send a chat completion to Groq. Returns the assistant text, or `null` when
 * Groq is not configured or the request fails — callers fall back to heuristics.
 */
export async function groqChat(options: {
  messages: GroqMessage[];
  model?: string;
  temperature?: number;
  /** Request a JSON object response (Groq `response_format`). */
  json?: boolean;
  signal?: AbortSignal;
}): Promise<string | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;

  const res = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: options.model ?? groqModel(),
      temperature: options.temperature ?? 0.2,
      ...(options.json ? { response_format: { type: "json_object" } } : {}),
      messages: options.messages,
    }),
    signal: options.signal,
  });
  if (!res.ok) return null;

  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  return json.choices?.[0]?.message?.content ?? null;
}
