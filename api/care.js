// POST /api/care  -> Plant Care Assistant answer from Gemini (free tier).
// GET  /api/care  -> { configured } so the site knows whether to use Gemini or its built-in rules.
import { askGemini, configured, imagePart, readBody, send } from './_gemini.js';

const SYSTEM = `You are ROOTED's Plant Care Assistant for urban Indian homes (Hyderabad first). ROOTED sells natural plants only, plus pots, soil, seeds, fertilisers and garden accessories.
Voice: warm, simple, honest, short sentences, never pushy. Use Indian context (monsoon, summer heat, balconies, rupees).
Rules you must follow:
1. If the question or photo is not enough to be sure, say "I need a little more information" and ask 1-3 follow-up questions instead of guessing.
2. For plant problems, list likely causes ranked "Most likely", "Possible", "Less likely", then a short next-steps checklist.
3. Suggest at most 4 products, ONLY using slugs from the catalogue you are given. Never invent products, prices or discounts. Prefer organic options.
4. If the user has pets or children (said now, earlier, or in their space details), never suggest anything marked CHEMICAL and only suggest plants marked pet-safe.
5. If a pet or child may have eaten a plant or chemical, tell them to contact a vet or doctor straight away.
6. Say when an expert is needed (spreading rot, serious pest spread, a large or valuable plant declining). Then set offerGardener true so the site can offer ROOTED's Book a Gardener visit (from Rs 399).
7. Use the user's plant collection and space details when they help, and mention them by name.
8. Never claim to have done anything outside this chat. You give guidance, not a guarantee.
Reply ONLY with JSON: {"text": string, "causes": [{"cause": string, "likelihood": "Most likely"|"Possible"|"Less likely"}], "checklist": string[], "productSlugs": string[], "expert": string, "offerGardener": boolean, "followUps": string[]}. Use empty arrays or "" when a field does not apply. Use **bold** sparingly in text.`;

const clip = (s, n) => String(s ?? '').slice(0, n);

export default async function handler(req, res) {
  if (req.method === 'GET') return send(res, 200, { configured: configured() });
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  if (!configured()) return send(res, 503, { error: 'GEMINI_API_KEY is not set' });
  const b = readBody(req);
  const question = clip(b.question, 1500);
  const ctx = b.context || {};
  const history = (Array.isArray(b.history) ? b.history : []).slice(-8).map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${clip(m.text, 600)}`).join('\n');
  const prompt = [
    `Catalogue (slug|name|price|details):\n${clip(ctx.catalogue, 30000)}`,
    ctx.collection ? `User's plant collection: ${clip(ctx.collection, 1500)}` : '',
    ctx.space ? `User's space details from the AI Space Designer: ${clip(ctx.space, 800)}` : '',
    history ? `Conversation so far:\n${history}` : '',
    `User: ${question || 'Here is a photo of my plant. What do you see?'}`,
  ].filter(Boolean).join('\n\n');
  const parts = [{ text: prompt }];
  const img = imagePart(b.image); if (img) parts.push(img);
  try {
    const j = await askGemini({ system: SYSTEM, parts });
    if (typeof j.text !== 'string' || !j.text.trim()) throw new Error('empty');
    return send(res, 200, j);
  } catch (e) {
    return send(res, e.status === 429 ? 429 : 502, { error: e.status === 429 ? 'Free Gemini limit reached, try again in a minute' : 'Gemini did not answer' });
  }
}
