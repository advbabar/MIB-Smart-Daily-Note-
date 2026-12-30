/**
 * The ONLY route to cloud AI. The app talks to your backend; the backend holds the model key.
 * EXPO_PUBLIC_* values are readable inside the APK, so put a URL here and never a secret.
 * Before production the backend must authenticate callers and rate-limit them.
 *
 * Contract: POST {url}/v1/summarize  { "text": string }  ->  { "result": string }
 */
export const AI_PROXY_URL = process.env.EXPO_PUBLIC_AI_PROXY_URL?.replace(/\/$/, '') ?? '';

export async function summarize(text: string, consent: boolean): Promise<string> {
  if (!consent) throw new Error('Turn on AI consent first.');
  if (!AI_PROXY_URL.startsWith('https://')) throw new Error('Cloud AI is not configured (an HTTPS backend URL is required).');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 30000);
  try {
    const res = await fetch(`${AI_PROXY_URL}/v1/summarize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`AI service error (${res.status}).`);
    const json = (await res.json()) as { result?: unknown };
    if (typeof json.result !== 'string') throw new Error('AI service sent an unexpected reply.');
    return json.result;
  } finally {
    clearTimeout(timer);
  }
}
