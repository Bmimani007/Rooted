// Shared helper for the Gemini serverless functions (Vercel, Node 18+).
// The key is read from the GEMINI_API_KEY environment variable on the server only. It is never sent to the browser.
// Free tier: use a Flash-Lite / Flash text model. Image generation models are not on the free tier, so none are used here.

const BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
// First model that answers wins. GEMINI_MODEL in Vercel overrides the first choice.
const MODELS = [process.env.GEMINI_MODEL, 'gemini-3.5-flash-lite', 'gemini-2.5-flash-lite', 'gemini-2.5-flash'].filter(Boolean);

export const configured = () => !!process.env.GEMINI_API_KEY;

export function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch { return {}; }
}

/** Splits a data URL into Gemini inline_data. Returns null for anything that is not a small jpeg/png/webp image. */
export function imagePart(dataUrl) {
  const m = typeof dataUrl === 'string' && dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!m || m[2].length > 3_500_000) return null;
  return { inline_data: { mime_type: m[1], data: m[2] } };
}

/** Calls Gemini and returns the parsed JSON reply. Throws on any failure so the caller can fall back. */
export async function askGemini({ system, parts, timeoutMs = 20000 }) {
  let lastErr;
  for (const model of MODELS) {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const r = await fetch(`${BASE}/${model}:generateContent`, {
        method: 'POST', signal: ctrl.signal,
        headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts }],
          generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 1500 },
        }),
      });
      if (r.status === 404 || r.status === 400 && model !== MODELS[MODELS.length - 1]) { lastErr = new Error(`${model}: ${r.status}`); continue; }
      if (!r.ok) throw Object.assign(new Error(`Gemini ${r.status}`), { status: r.status });
      const j = await r.json();
      const text = j.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
      return JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    } catch (e) { lastErr = e; if (e.status === 429 || e.name === 'AbortError') break; }
    finally { clearTimeout(t); }
  }
  throw lastErr || new Error('Gemini unavailable');
}

export function send(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  res.status(status).json(body);
}
