/**
 * Mock AI layer for the Space Designer and Plant Care Assistant.
 * Rule-based logic over the same product service the shop uses, so admin-added products are recommended immediately.
 * If the host offers an LLM ("sample" capability on Claude artifacts), `llm()` returns it and the UI can opt in.
 * To use a real model/back-end later, replace the functions in this file — the UI only depends on their return shapes.
 */
import type { Product, Light, ChatMessage } from '../types';
import { getAllProducts, getProduct, effectivePrice, isTrialEligible, isChemical, collectionPlants } from './productService';
import { read } from './storage';
import { KNOWLEDGE, MANUALS, type Problem } from '../data/care';

export type AreaType = 'bedroom' | 'living-room' | 'balcony' | 'terrace' | 'office-desk' | 'hostel-room' | 'kitchen' | 'garden' | 'other';
export interface DesignCriteria {
  areaType: AreaType | ''; light: Light | 'unsure'; windowDir: string; size: 'small' | 'medium' | 'large'; placement: 'indoor' | 'outdoor';
  pets: boolean; children: boolean; budget: number; maintenance: 1 | 2 | 3; experience: 'beginner' | 'some' | 'expert';
  style: 'minimal' | 'boho' | 'modern' | 'classic'; accessories: { pots: boolean; stands: boolean; pebbles: boolean; turf: boolean; decor: boolean };
  includeTrial: boolean;
}
export const DEFAULT_CRITERIA: DesignCriteria = {
  areaType: '', light: 'unsure', windowDir: 'not-sure', size: 'medium', placement: 'indoor', pets: false, children: false, budget: 5000,
  maintenance: 2, experience: 'beginner', style: 'minimal', accessories: { pots: true, stands: true, pebbles: true, turf: false, decor: true }, includeTrial: true,
};

const LIGHT_RANK: Record<Light, number> = { low: 0, 'bright-indirect': 1, 'bright-direct': 2 };
const LIGHT_WORD: Record<Light, string> = { low: 'low light', 'bright-indirect': 'bright, indirect light', 'bright-direct': 'direct sun' };

export interface Recommendation { product: Product; reason: string; score: number }
export function recommendPlants(c: Partial<DesignCriteria> & { maxPrice?: number }, n = 8, pool = getAllProducts()): Recommendation[] {
  const light = c.light && c.light !== 'unsure' ? c.light : c.placement === 'outdoor' ? 'bright-direct' : 'bright-indirect';
  const plants = pool.filter((p) => p.family === 'plant' && p.plant && p.stock > 0);
  const scored = plants.map((p) => {
    const pl = p.plant!; const reasons: string[] = []; let s = 0;
    if ((c.pets || c.children) && !pl.petSafe) return null;
    if (c.maxPrice && effectivePrice(p) > c.maxPrice) return null;
    const diff = LIGHT_RANK[pl.light] - LIGHT_RANK[light as Light];
    if (diff === 0) { s += 4; reasons.push(`happy in ${LIGHT_WORD[pl.light]}`); }
    else if (diff < 0) { s += pl.light === 'low' ? 2.5 : 1.5; reasons.push(`copes with ${LIGHT_WORD[light as Light]}`); }
    else if (diff === 1 && light === 'bright-indirect') s -= 1; else s -= 4;
    if (c.areaType && pl.spaces.includes(c.areaType)) { s += 3; reasons.push(`a favourite for ${c.areaType.replace('-', ' ')}s`); }
    if (c.placement && pl.placement !== c.placement && !(c.placement === 'indoor' && pl.light !== 'bright-direct')) s -= 3;
    const comfort = c.maintenance ?? (c.experience === 'beginner' ? 1 : 2);
    if (pl.maintenance <= comfort) { s += 2; if (pl.maintenance === 1) reasons.push('very easy care'); } else s -= 2 * (pl.maintenance - comfort);
    if (c.experience === 'beginner' && pl.maintenance === 3) s -= 2;
    if (c.pets || c.children) reasons.push('safe around pets');
    if (c.size === 'small' && ['fiddle', 'banana', 'papaya', 'topiary'].includes(p.art.type as string)) s -= 3;
    if (c.size === 'large' && ['fiddle', 'monstera', 'palm', 'rubber', 'banana'].includes(p.art.type as string)) s += 1.5;
    if (c.includeTrial && isTrialEligible(p)) s += 0.8;
    if (p.bestSeller) s += 0.6;
    s += p.rating / 10;
    return { product: p, score: s, reason: cap(reasons.slice(0, 3).join(', ') || 'a well-rounded, adaptable plant') + '.' };
  }).filter(Boolean) as Recommendation[];
  scored.sort((a, b) => b.score - a.score);
  // keep variety: at most 2 of the same art type
  const out: Recommendation[] = []; const seen: Record<string, number> = {};
  for (const r of scored) { const t = r.product.art.type as string; if ((seen[t] = (seen[t] || 0) + 1) <= 2) out.push(r); if (out.length >= n) break; }
  return out;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------------- Budget plan ----------------
export type PlanGroup = 'plants' | 'pots' | 'soil';
export interface PlanLine { key: string; productId: string; variantId?: string; qty: number; unit: number; group: PlanGroup; mode: 'buy' | 'trial'; reason?: string }
export interface BudgetPlan { lines: PlanLine[]; total: number; budget: number; split: Record<PlanGroup, number>; tooSmall: boolean; minimum: number; upgradeLater: PlanLine[] }

const MIN_FOR_SIZE = { small: 1200, medium: 3500, large: 9000 };
const TARGET_PLANTS = { small: 3, medium: 5, large: 8 };
const bySlug = (s: string) => getProduct(s);
const STYLE_POTS: Record<DesignCriteria['style'], string[]> = {
  minimal: ['ceramic-pot-matte-white-6', 'ceramic-pot-sage-green-8', 'self-watering-pot-white-7'],
  boho: ['terracotta-pot-classic-6', 'macrame-plant-hanger', 'terracotta-pot-classic-10', 'hanging-basket-coir-10'],
  modern: ['ceramic-pot-charcoal-ribbed-10', 'cement-planter-grey-12', 'fibreglass-planter-tall-black'],
  classic: ['terracotta-pot-classic-6', 'terracotta-pot-classic-10', 'ceramic-pot-sage-green-8'],
};
const STYLE_STAND: Record<DesignCriteria['style'], string> = { minimal: 'corner-plant-stand-white', boho: 'tiered-iron-plant-stand-black', modern: 'single-pot-stand-mid-century-gold', classic: 'tiered-iron-plant-stand-black' };

export function buildBudgetPlan(c: DesignCriteria, recs: Recommendation[]): BudgetPlan {
  const budget = Math.max(300, c.budget);
  const anyAcc = c.accessories.pots || c.accessories.stands;
  const anySoil = true;
  const plantShare = anyAcc ? 0.6 : 0.85;
  const potShare = anyAcc ? 0.25 : 0;
  const soilShare = 1 - plantShare - potShare;
  const lines: PlanLine[] = []; const upgrade: PlanLine[] = [];
  let k = 0; const key = () => `l${k++}`;

  // Plants — pick variant size by money per plant
  let plantBudget = budget * plantShare;
  const target = Math.max(1, Math.min(recs.length, Math.round(TARGET_PLANTS[c.size] * Math.min(1.6, Math.max(0.5, budget / (MIN_FOR_SIZE[c.size] * 2))))));
  const perPlant = plantBudget / target;
  let trialCount = 0;
  for (const r of recs) {
    const p = r.product;
    const vs = p.variants.length ? [...p.variants].sort((a, b) => b.price - a.price) : [{ id: undefined as unknown as string, price: effectivePrice(p) }];
    const v = vs.find((x) => x.price <= perPlant * 1.15) ?? vs[vs.length - 1];
    const line: PlanLine = { key: key(), productId: p.id, variantId: v.id, qty: 1, unit: v.price, group: 'plants', mode: 'buy', reason: r.reason };
    if (c.includeTrial && isTrialEligible(p) && trialCount < 3) { line.mode = 'trial'; trialCount++; }
    if (v.price <= plantBudget && lines.filter((l) => l.group === 'plants').length < target) { lines.push(line); plantBudget -= v.price; }
    else upgrade.push(line);
  }
  // roll leftover plant money into a second unit of the cheapest pick if large space
  // Pots & stands
  let potBudget = budget * potShare + Math.max(0, plantBudget * 0.5);
  if (c.accessories.pots) {
    const pots = STYLE_POTS[c.style].map(bySlug).filter(Boolean) as Product[];
    lines.filter((l) => l.group === 'plants').forEach((pl, i) => {
      const pot = [...pots].sort((a, b) => effectivePrice(b) - effectivePrice(a)).find((x) => effectivePrice(x) <= potBudget / Math.max(1, lines.filter((l) => l.group === 'plants').length - i)) ?? null;
      if (pot && effectivePrice(pot) <= potBudget) {
        const existing = lines.find((l) => l.productId === pot.id);
        if (existing) existing.qty++; else lines.push({ key: key(), productId: pot.id, qty: 1, unit: effectivePrice(pot), group: 'pots', mode: 'buy' });
        potBudget -= effectivePrice(pot);
      } else if (pots[0]) upgrade.push({ key: key(), productId: pots[0].id, qty: 1, unit: effectivePrice(pots[0]), group: 'pots', mode: 'buy' });
    });
  }
  if (c.accessories.stands) {
    const st = bySlug(c.placement === 'outdoor' ? 'balcony-rail-pot-holder' : STYLE_STAND[c.style]) ?? bySlug('tiered-iron-plant-stand-black');
    if (st) { const line = { key: key(), productId: st.id, qty: 1, unit: effectivePrice(st), group: 'pots' as const, mode: 'buy' as const }; if (effectivePrice(st) <= potBudget) { lines.push(line); potBudget -= line.unit; } else upgrade.push(line); }
  }
  // Soil, pebbles, decor
  let soilBudget = budget * soilShare + Math.max(0, potBudget) + Math.max(0, plantBudget * 0.5);
  const wants: string[] = [];
  if (anySoil) wants.push(recs.some((r) => r.product.plant?.water === 'low') ? 'succulent-and-cactus-mix-2-kg' : 'premium-potting-mix-5-kg');
  if (c.accessories.pebbles) wants.push(c.style === 'modern' ? 'black-pebbles-1-kg' : c.style === 'boho' ? 'river-pebbles-mixed-2-kg' : 'white-pebbles-1-kg');
  if (c.accessories.turf && (c.placement === 'outdoor' || ['balcony', 'terrace'].includes(c.areaType))) wants.push(c.size === 'large' ? 'grass-carpet-35mm-2-2-m' : 'grass-carpet-10mm-2-1-m');
  if (c.accessories.decor) wants.push(c.placement === 'outdoor' ? 'solar-garden-lights-set-of-4' : 'warm-fairy-lights-10-m');
  if (c.accessories.decor && budget >= 15000) wants.push(c.placement === 'outdoor' ? 'buddha-garden-statue' : 'tabletop-water-fountain');
  if (!(c.pets || c.children)) wants.push('vermicompost-5-kg'); else wants.push('vermicompost-5-kg');
  for (const s of wants) {
    const p = bySlug(s); if (!p) continue;
    const line = { key: key(), productId: p.id, qty: 1, unit: effectivePrice(p), group: 'soil' as const, mode: 'buy' as const };
    if (line.unit <= soilBudget) { lines.push(line); soilBudget -= line.unit; } else upgrade.push(line);
  }
  // Large budgets: add a second statement plant if there is still room
  const spent = () => lines.reduce((t, l) => t + l.unit * l.qty, 0);
  for (const u of [...upgrade]) {
    if (spent() + u.unit <= budget) { lines.push(u); upgrade.splice(upgrade.indexOf(u), 1); }
  }
  const total = spent();
  const split = { plants: 0, pots: 0, soil: 0 } as Record<PlanGroup, number>;
  lines.forEach((l) => (split[l.group] += l.unit * l.qty));
  const minimum = MIN_FOR_SIZE[c.size];
  return { lines, total, budget, split, tooSmall: budget < minimum, minimum, upgradeLater: upgrade.slice(0, 6) };
}

export function alternativesFor(line: PlanLine, c: DesignCriteria, exclude: string[]): Product[] {
  const p = getProduct(line.productId); if (!p) return [];
  if (line.group === 'plants') return recommendPlants(c, 20).map((r) => r.product).filter((x) => !exclude.includes(x.id)).slice(0, 6);
  return getAllProducts().filter((x) => x.family === 'accessory' && x.category === p.category && x.id !== p.id && !isChemical(x)).slice(0, 6);
}

// ---------------- Space analysis ----------------
export interface SpaceAnalysis {
  areaType: string; apparentLight: string; floorSpace: string; shelfSpace: string; confidence: 'photo' | 'answers'; brightness?: number;
  needsMoreInfo: string[]; notes: string[];
}
export async function measureBrightness(dataUrl: string): Promise<number> {
  return new Promise((res) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = 48; c.height = 48;
        const ctx = c.getContext('2d')!; ctx.drawImage(img, 0, 0, 48, 48);
        const d = ctx.getImageData(0, 0, 48, 48).data; let sum = 0;
        for (let i = 0; i < d.length; i += 4) sum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
        res(sum / (d.length / 4) / 255);
      } catch { res(0.5); }
    };
    img.onerror = () => res(0.5);
    img.src = dataUrl;
  });
}
export async function analyseSpace(c: DesignCriteria, photo?: string): Promise<SpaceAnalysis> {
  const needs: string[] = [];
  const notes = ['Photos cannot reliably show sunlight direction, seasons or ventilation, so these results may be refined by your answers.'];
  let brightness: number | undefined; let apparent = '';
  if (photo) {
    brightness = await measureBrightness(photo);
    apparent = brightness > 0.62 ? 'Bright (lots of daylight in the photo)' : brightness > 0.4 ? 'Medium (some daylight visible)' : 'Dim (little daylight in the photo)';
  }
  if (!c.areaType) needs.push('What kind of space is this: bedroom, living room, balcony, desk, kitchen or something else?');
  if (c.light === 'unsure' && !photo) needs.push('Does direct sunlight fall on this spot at any time of day, or is it bright without direct sun, or fairly dim?');
  if (c.light === 'unsure' && photo) notes.push('You were not sure about the light, so we used the brightness of your photo as a first guess. Tell us more for better picks.');
  const areaLabel = c.areaType ? c.areaType.replace('-', ' ').replace(/\b\w/g, (m) => m.toUpperCase()) : 'Not sure yet';
  const sizeWord = { small: 'Compact', medium: 'Moderate', large: 'Generous' }[c.size];
  return {
    areaType: areaLabel + (photo ? ' (from your answer, checked against the photo)' : ' (from your answers)'),
    apparentLight: c.light !== 'unsure' ? `${LIGHT_WORD[c.light as Light][0].toUpperCase()}${LIGHT_WORD[c.light as Light].slice(1)} (your answer)${apparent ? ` · photo looks ${apparent.split(' ')[0].toLowerCase()}` : ''}` : apparent || 'Unknown',
    floorSpace: `${sizeWord} floor area${c.areaType === 'office-desk' ? ' (desk surface)' : ''}`,
    shelfSpace: c.areaType === 'office-desk' || c.size === 'small' ? 'Limited: we favour compact and trailing plants' : 'Room for a stand or shelf grouping',
    confidence: photo ? 'photo' : 'answers', brightness, needsMoreInfo: needs, notes,
  };
}
export const lightFromBrightness = (b?: number): Light => (b == null ? 'bright-indirect' : b > 0.62 ? 'bright-indirect' : b > 0.4 ? 'bright-indirect' : 'low');

// ---------------- Design layout (rule-based compositing) ----------------
export interface Placed { key: string; productId: string; x: number; y: number; scale: number; rot: number; zone: string }
const TALL = ['fiddle', 'monstera', 'palm', 'rubber', 'banana', 'papaya', 'tree', 'snake', 'topiary', 'bamboo', 'ponytail'];
export function layoutDesign(lines: PlanLine[], c: DesignCriteria): Placed[] {
  const out: Placed[] = []; const budgetScale = Math.min(1.25, Math.max(0.8, 0.8 + c.budget / 40000));
  const sizeScale = { small: 0.85, medium: 1, large: 1.12 }[c.size];
  const floorSlots = [[12, 88], [86, 88], [30, 92], [68, 92], [50, 90], [4, 86], [94, 86]];
  const shelfSlots = [[22, 62], [78, 60], [40, 64], [60, 64], [50, 58]];
  const hangSlots = [[18, 22], [82, 20], [50, 16]];
  let f = 0, s = 0, h = 0;
  const hasStand = lines.some((l) => getProduct(l.productId)?.category === 'iron-stands');
  lines.forEach((l) => {
    const p = getProduct(l.productId); if (!p) return;
    const t = p.art.type as string; const big = l.variantId === 'l' ? 1.2 : l.variantId === 'm' ? 1 : 0.82;
    let zone = 'floor'; let pos = floorSlots[f % floorSlots.length]; let scale = 1;
    if (p.family === 'plant') {
      if (t === 'hanging' || t === 'pearls' || (p.subcategories.includes('climbers-hanging') && t !== 'pothos' && t !== 'monstera' && !TALL.includes(t) && h < 2)) { zone = 'hanging'; pos = hangSlots[h++ % hangSlots.length]; scale = 0.8; }
      else if (TALL.includes(t) && f < 5) { pos = floorSlots[f++ % floorSlots.length]; scale = 1.25; }
      else if (hasStand || c.areaType === 'office-desk') { zone = 'shelf'; pos = shelfSlots[s++ % shelfSlots.length]; scale = 0.75; }
      else { pos = floorSlots[f++ % floorSlots.length]; scale = 0.95; }
      scale *= big;
    } else if (p.category === 'iron-stands') { zone = 'floor'; pos = [50, 90]; scale = 1.3; }
    else if (p.category === 'grass-carpets') { zone = 'ground'; pos = [50, 97]; scale = 2.2; }
    else if (p.category === 'stones-pebbles') { zone = 'ground'; pos = [36 + (s % 3) * 12, 96]; scale = 0.6; }
    else if (p.category === 'garden-decor') {
      if (['lights', 'chime', 'feeder'].includes(p.art.kind as string)) { zone = 'hanging'; pos = [50, 10]; scale = 1.1; } else { pos = [76, 90]; scale = 0.9; }
    } else return; // pots are drawn with their plants; soil bags are not shown
    out.push({ key: l.key, productId: p.id, x: pos[0], y: pos[1], scale: +(scale * budgetScale * sizeScale).toFixed(2), rot: 0, zone });
  });
  return out;
}

// ---------------- Plant Care Assistant ----------------
export interface CareReply { text: string; causes?: { cause: string; likelihood: string }[]; checklist?: string[]; productIds?: string[]; expert?: string; offerGardener?: boolean; followUps?: string[]; manualSlug?: string }

const PEST_WORDS = ['pest', 'insect', 'bug', 'bugs'];
export function careReply(text: string, history: ChatMessage[], hasImage = false): CareReply {
  const q = text.toLowerCase();
  const context = history.filter((m) => m.role === 'user').map((m) => m.text.toLowerCase()).join(' ') + ' ' + q;
  const petsOrKids = /\b(cat|cats|dog|dogs|pet|pets|puppy|kitten|child|children|kid|kids|baby|toddler)\b/.test(context);
  const safe = (ids: string[]) => ids.map((s) => getProduct(s)).filter((p): p is Product => !!p && p.status === 'published').filter((p) => !(petsOrKids && isChemical(p))).map((p) => p.id);

  // Recommendation intent
  if (/(suggest|recommend|which plant|what plant|good plant|best plant|plant for|plants for|gift|buy)/.test(q) && !/fertili[sz]er/.test(q)) {
    const budgetMatch = q.match(/(?:under|below|less than|within|upto|up to|₹|rs\.?|inr)\s*₹?\s*(\d[\d,]*)/);
    const maxPrice = budgetMatch ? Number(budgetMatch[1].replace(/,/g, '')) : undefined;
    const light: Light | 'unsure' = /(dark|low light|no sun|dim|north|no window|windowless|shade)/.test(q) ? 'low' : /(sunny|full sun|direct sun|terrace|south|west)/.test(q) ? 'bright-direct' : /(bright|window)/.test(q) ? 'bright-indirect' : 'unsure';
    const area = (['bedroom', 'balcony', 'kitchen', 'terrace', 'garden'] as const).find((a) => q.includes(a)) ?? (q.includes('desk') || q.includes('office') ? 'office-desk' : q.includes('hostel') || q.includes('pg') ? 'hostel-room' : q.includes('living') ? 'living-room' : '');
    if (light === 'unsure' && !area && !maxPrice) {
      return { text: 'I need a little more information to suggest the right plant.', followUps: ['Where will it live (bedroom, desk, balcony, kitchen)?', 'Does the spot get direct sun, bright light without sun, or is it fairly dim?', 'Any budget, and do you have pets or small children?'] };
    }
    const recs = recommendPlants({ light, areaType: area as AreaType, pets: petsOrKids, maxPrice, experience: /(beginner|first|easy|lazy|busy|forget)/.test(q) ? 'beginner' : 'some', placement: ['balcony', 'terrace', 'garden'].includes(area) ? 'outdoor' : 'indoor' }, 4);
    if (!recs.length) return { text: `I could not find a plant that matches all of that${maxPrice ? ` under ₹${maxPrice}` : ''}. Try a slightly higher budget, or tell me more about the light.`, followUps: ['Could the budget stretch a little?'] };
    return {
      text: `Here are ${recs.length} plants that should suit ${area ? `a ${area.replace('-', ' ')}` : 'that spot'}${light !== 'unsure' ? ` with ${LIGHT_WORD[light]}` : ''}${maxPrice ? ` under ₹${maxPrice}` : ''}${petsOrKids ? ', all considered pet-safe' : ''}. ${recs[0].product.name}: ${recs[0].reason}`,
      productIds: recs.map((r) => r.product.id),
      followUps: light === 'unsure' ? ['Tell me how much light the spot gets and I can narrow this down.'] : undefined,
    };
  }

  // Generic "pests" → ask which pest
  if (PEST_WORDS.some((w) => q.split(/\W+/).includes(w)) && !KNOWLEDGE.some((k) => k.id.startsWith('pests') && k.keywords.some((kw) => q.includes(kw)))) {
    return { text: 'Pests are common and usually easy to fix early. Which one looks closest to what you see?', followUps: ['White cottony spots (mealybugs)', 'Tiny green or black insects on new growth (aphids)', 'Fine webs and speckled leaves (spider mites)', 'Small flies around the soil (fungus gnats)', 'Brown bumps on stems (scale)'] };
  }

  // Problem matching
  const scoreOn = (txt: string) => KNOWLEDGE.map((k) => ({ k, s: k.keywords.reduce((t, kw) => t + (txt.includes(kw) ? kw.length : 0), 0) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  let scored = scoreOn(q);
  const continuing = !scored.length && history.length > 1;
  if (continuing) scored = scoreOn(history.filter((m) => m.role === 'user').slice(-2).map((m) => m.text.toLowerCase()).join(' '));
  const plantMention = MANUALS.find((m) => q.includes(m.plant.toLowerCase().split(' (')[0].toLowerCase()) || q.includes(m.slug.replace('-', ' ')));
  if (!scored.length) {
    if (hasImage) return { text: 'Thanks for the photo. A photo alone is often not enough for me to be sure, so I would rather ask than guess.', followUps: ['What change have you noticed: colour, spots, drooping, insects, or slow growth?', 'How often do you water, and does the pot have a drainage hole?', 'How much light does it get?'] };
    if (plantMention) { const man = MANUALS.find((m) => m === plantMention)!; return { text: `Here is the short version for ${man.plant}: ${man.sections[0].text} ${man.sections[1].text} The full care manual is linked below.`, manualSlug: man.slug }; }
    return { text: 'I need a little more information. Could you describe what you are seeing?', followUps: ['Which plant is it?', 'What has changed: leaf colour, spots, drooping, insects, or no growth?', 'Where is it kept and how often do you water?'] };
  }
  const top: Problem = scored[0].k;
  const products = safe(top.products);
  const chemicalNote = petsOrKids ? ' Since you mentioned pets or children, I have only suggested organic options.' : '';
  return {
    text: `${continuing ? 'Thanks, that helps. ' : ''}${hasImage ? 'Thanks for the photo. Based on it and what you described, ' : ''}this sounds like **${top.title.toLowerCase()}**. Here are the likely causes and what to do.${chemicalNote}`,
    causes: top.causes, checklist: top.steps, productIds: products, expert: top.expert, offerGardener: !!top.serious || /serious|dying|dead|help|urgent/.test(q),
    followUps: continuing ? undefined : top.followUps, manualSlug: plantMention?.slug,
  };
}

// ---------------- Optional LLM (Claude artifact "sample" capability) ----------------
type SampleFn = ((input: string | { role: string; content: string }[], opts?: Record<string, unknown>) => Promise<{ text: string }>) & { limits?: () => Promise<{ images?: boolean }> };
declare global { interface Window { claude?: { use: (n: string) => Promise<unknown> } } }
let samplePromise: Promise<SampleFn | null> | null = null;
export function llm(): Promise<SampleFn | null> {
  if (!samplePromise) {
    samplePromise = new Promise((resolve) => {
      let tries = 0;
      const attempt = () => {
        if (window.claude?.use) { window.claude.use('sample').then((s) => resolve((s as SampleFn) || null)).catch(() => resolve(null)); return; }
        if (++tries > 20) return resolve(null);
        setTimeout(attempt, 500);
      };
      attempt();
    });
  }
  return samplePromise;
}
export async function careReplyLLM(text: string, history: ChatMessage[], image?: Blob): Promise<CareReply | null> {
  const sample = await llm(); if (!sample) return null;
  const catalog = getAllProducts().filter((p) => p.family !== 'bundle').map((p) => `${p.slug}|${p.name}|₹${effectivePrice(p)}${p.plant ? `|${p.plant.light}|${p.plant.petSafe ? 'pet-safe' : 'not pet-safe'}` : ''}${isChemical(p) ? '|CHEMICAL' : ''}`).join('\n');
  const prompt = `You are ROOTED's Plant Care Assistant for urban India. Warm, simple, honest, short sentences. Never pushy.
Rules: rank possible causes by likelihood; give a short next-steps checklist; suggest at most 4 products ONLY from the catalogue slugs below; never suggest CHEMICAL products if the user mentioned pets or children; if information or the photo is not enough, say "I need a little more information" and ask follow-up questions instead of guessing; say when an expert is needed; for pet poisoning tell them to call a vet.
Reply ONLY with JSON: {"text": string, "causes": [{"cause": string, "likelihood": "Most likely"|"Possible"|"Less likely"}], "checklist": string[], "productSlugs": string[], "expert": string, "offerGardener": boolean, "followUps": string[]}
Catalogue (slug|name|price|light|pet):\n${catalog}\n\nConversation so far:\n${history.slice(-6).map((m) => `${m.role}: ${m.text}`).join('\n')}\nuser: ${text}`;
  try {
    const opts: Record<string, unknown> = { modelTier: 'quick', cache: false };
    if (image && sample.limits && (await sample.limits()).images) opts.images = [image];
    const res = await sample(prompt, opts);
    const json = JSON.parse(res.text.slice(res.text.indexOf('{'), res.text.lastIndexOf('}') + 1));
    const ids = (json.productSlugs || []).map((s: string) => getProduct(s)?.id).filter(Boolean);
    return { text: json.text, causes: json.causes, checklist: json.checklist, productIds: ids, expert: json.expert, offerGardener: json.offerGardener, followUps: json.followUps };
  } catch { return null; }
}

/** Optional vision pass: asks the host LLM to describe the uploaded space. Returns null when unavailable. */
export async function visionAnalyse(photoDataUrl: string): Promise<{ areaType?: string; light?: string; floor?: string; shelf?: string; notes?: string } | null> {
  const sample = await llm(); if (!sample) return null;
  try {
    if (!sample.limits || !(await sample.limits()).images) return null;
    const blob = await (await fetch(photoDataUrl)).blob();
    const res = await Promise.race([
      sample('Look at this photo of a space in an Indian home. Reply ONLY with JSON {"areaType": one of bedroom|living-room|balcony|terrace|office-desk|hostel-room|kitchen|garden|other, "light": one of low|bright-indirect|bright-direct, "floor": short phrase on free floor space, "shelf": short phrase on shelf/surface space, "notes": one honest sentence about what the photo cannot show}.', { images: [blob], modelTier: 'quick' }),
      new Promise<null>((r) => setTimeout(() => r(null), 20000)),
    ]);
    if (!res) return null;
    return JSON.parse(res.text.slice(res.text.indexOf('{'), res.text.lastIndexOf('}') + 1));
  } catch { return null; }
}

// ---------------- Gemini (free tier) through the site's own /api functions on Vercel ----------------
// The API key lives only in the server's GEMINI_API_KEY variable. The artifact and offline builds have no server, so they skip this.
let geminiPromise: Promise<boolean> | null = null;
async function postJSON<T>(url: string, body?: unknown, ms = 25000): Promise<T> {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, body === undefined ? { signal: ctrl.signal } : { method: 'POST', signal: ctrl.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return (await r.json()) as T;
  } finally { clearTimeout(t); }
}
export function geminiAvailable(): Promise<boolean> {
  if (import.meta.env.VITE_ROUTER === 'hash' || location.protocol === 'file:') return Promise.resolve(false);
  if (!geminiPromise) geminiPromise = postJSON<{ configured?: boolean }>('/api/care', undefined, 4000).then((j) => !!j.configured).catch(() => false);
  return geminiPromise;
}

const PETS_RE = /\b(cat|cats|dog|dogs|pet|pets|puppy|kitten|child|children|kid|kids|baby|toddler)\b/;
function designerDraft(): Partial<DesignCriteria> | null {
  return read<{ c?: Partial<DesignCriteria> } | null>('designer:draft', null)?.c ?? null;
}
function careContext() {
  const catalogue = getAllProducts().filter((p) => p.status === 'published' && p.family !== 'bundle' && p.stock > 0).map((p) => [p.slug, p.name, `Rs${effectivePrice(p)}`,
    p.plant ? `${p.plant.light}, water ${p.plant.water}, ${p.plant.petSafe ? 'pet-safe' : 'NOT pet-safe'}${isTrialEligible(p) ? ', try-at-home' : ''}` : p.accessory?.nature === 'organic' ? 'organic' : '',
    isChemical(p) ? 'CHEMICAL' : ''].filter(Boolean).join('|')).join('\n');
  const collection = collectionPlants.all().map((c) => c.name).join(', ');
  const d = designerDraft();
  const space = d && d.areaType ? `${d.areaType}, light ${d.light}, ${d.placement}, size ${d.size}, budget Rs${d.budget}${d.pets ? ', has pets' : ''}${d.children ? ', has young children' : ''}, style ${d.style}` : '';
  return { catalogue, collection, space };
}
export async function careReplyGemini(text: string, history: ChatMessage[], image?: string): Promise<CareReply | null> {
  if (!(await geminiAvailable())) return null;
  try {
    const j = await postJSON<{ text: string; causes?: CareReply['causes']; checklist?: string[]; productSlugs?: string[]; expert?: string; offerGardener?: boolean; followUps?: string[] }>('/api/care', {
      question: text, image, history: history.filter((m) => m.id !== 'w').slice(-8).map((m) => ({ role: m.role, text: m.text })), context: careContext(),
    });
    const d = designerDraft();
    const careful = PETS_RE.test([...history.filter((m) => m.role === 'user').map((m) => m.text), text].join(' ').toLowerCase()) || !!d?.pets || !!d?.children;
    // Re-check the model's picks here: only real, published products, and no chemicals or unsafe plants around pets and children.
    const productIds = (j.productSlugs || []).map((s) => getProduct(s)).filter((p): p is Product => !!p && p.status === 'published')
      .filter((p) => !(careful && (isChemical(p) || (p.plant && !p.plant.petSafe)))).map((p) => p.id).slice(0, 4);
    const nz = <T,>(a?: T[]) => (a && a.length ? a : undefined);
    return { text: j.text, causes: nz(j.causes), checklist: nz(j.checklist), productIds, expert: j.expert || undefined, offerGardener: !!j.offerGardener, followUps: nz(j.followUps) };
  } catch { return null; }
}

export interface VisionResult { areaType?: string; light?: string; floor?: string; shelf?: string; notes?: string }
export async function geminiAnalyse(photo: string): Promise<VisionResult | null> {
  if (!(await geminiAvailable())) return null;
  try { return await postJSON<VisionResult>('/api/space', { mode: 'analyse', image: photo }, 20000); } catch { return null; }
}
/** Asks Gemini where each item should sit on the user's own photo. Returns the layout with Gemini's positions, or null. */
export async function geminiPlace(photo: string, placed: Placed[], c: DesignCriteria): Promise<{ placed: Placed[]; note: string } | null> {
  if (!placed.length || !(await geminiAvailable())) return null;
  const items = placed.map((p) => { const pr = getProduct(p.productId); const t = pr?.art.type as string; return { key: p.key, name: pr?.name ?? '', kind: p.zone === 'floor' && pr?.family === 'plant' && TALL.includes(t) ? 'tall floor plant' : p.zone === 'floor' && pr?.family === 'plant' ? 'small plant' : p.zone }; });
  try {
    const j = await postJSON<{ placements: { key: string; x: number; y: number; scale: number }[]; note: string }>('/api/space', { mode: 'place', image: photo, items, space: `${c.areaType || 'space'}, ${c.placement}, ${c.size}` }, 25000);
    if (!j.placements?.length) return null;
    const by = new Map(j.placements.map((p) => [p.key, p]));
    return { placed: placed.map((p) => { const g = by.get(p.key); return g ? { ...p, x: g.x, y: g.y, scale: +(p.scale * g.scale).toFixed(2) } : p; }), note: j.note };
  } catch { return null; }
}
