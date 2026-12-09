// POST /api/space  -> free Gemini vision for the AI Space Designer.
//   mode "analyse": what kind of space the photo shows, how bright it looks, free floor and shelf space.
//   mode "place":   where each recommended ROOTED item should sit on the user's own photo (percent positions),
//                   so the real product cut-outs are placed on the floor, shelves, railing or ceiling they can see.
// Gemini image generation is not on the free tier, so the site composites real product images instead of generating a new photo.
import { askGemini, configured, imagePart, readBody, send } from './_gemini.js';

const ANALYSE = `You look at a photo of a space in an Indian home and describe it for a plant shop's space designer. Be honest: a photo cannot show sun direction over the day, seasons or ventilation.
Reply ONLY with JSON {"areaType": "bedroom"|"living-room"|"balcony"|"terrace"|"office-desk"|"hostel-room"|"kitchen"|"garden"|"other", "light": "low"|"bright-indirect"|"bright-direct", "floor": short phrase on free floor space, "shelf": short phrase on shelf or surface space, "notes": one honest sentence about what the photo cannot show}.`;

const PLACE = `You place plants and garden items on a photo of a real space, for a plant shop's preview image.
Coordinates are percentages of the photo: x from the left edge (0-100) is the horizontal centre of the item; y from the top (0-100) is where the item's BASE touches its surface (floor, shelf, table, railing ledge, ground). For hanging items, y is where the bottom of the hanging pot should be, a little below the ceiling or railing top.
Rules: put floor items on visible empty floor, not on furniture, people, doors or windows; put small plants on visible shelves, tables, sills or ledges if there are any, otherwise on the floor near walls; tall plants go in corners or beside furniture; hanging items near the ceiling or a railing; ground items (grass carpet, pebbles) along the floor. Avoid overlaps and keep items inside the photo (x 6-94). "scale" is 0.6-1.6 relative to the default size, smaller when the surface is far from the camera.
Reply ONLY with JSON {"placements": [{"key": string, "x": number, "y": number, "scale": number}], "note": one short sentence on how you arranged them}.`;

const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);

export default async function handler(req, res) {
  if (req.method === 'GET') return send(res, 200, { configured: configured() });
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  if (!configured()) return send(res, 503, { error: 'GEMINI_API_KEY is not set' });
  const b = readBody(req);
  const img = imagePart(b.image);
  if (!img) return send(res, 400, { error: 'A jpeg, png or webp photo is required' });
  try {
    if (b.mode === 'place') {
      const items = (Array.isArray(b.items) ? b.items : []).slice(0, 20).map((i) => ({ key: String(i.key).slice(0, 20), name: String(i.name).slice(0, 80), kind: String(i.kind).slice(0, 20) }));
      if (!items.length) return send(res, 400, { error: 'No items' });
      const j = await askGemini({ system: PLACE, parts: [{ text: `Space: ${String(b.space || '').slice(0, 300)}\nItems (key | name | kind):\n${items.map((i) => `${i.key} | ${i.name} | ${i.kind}`).join('\n')}` }, img] });
      const keys = new Set(items.map((i) => i.key));
      const placements = (j.placements || []).filter((p) => keys.has(String(p.key))).map((p) => ({ key: String(p.key), x: num(p.x, 4, 96, 50), y: num(p.y, 8, 99, 90), scale: num(p.scale, 0.6, 1.6, 1) }));
      return send(res, 200, { placements, note: String(j.note || '').slice(0, 300) });
    }
    const j = await askGemini({ system: ANALYSE, parts: [{ text: 'Describe this space.' }, img] });
    return send(res, 200, { areaType: j.areaType, light: j.light, floor: String(j.floor || '').slice(0, 120), shelf: String(j.shelf || '').slice(0, 120), notes: String(j.notes || '').slice(0, 300) });
  } catch (e) {
    return send(res, e.status === 429 ? 429 : 502, { error: e.status === 429 ? 'Free Gemini limit reached, try again in a minute' : 'Gemini did not answer' });
  }
}
