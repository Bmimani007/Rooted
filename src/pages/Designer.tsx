import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { Light } from '../types';
import { DEFAULT_CRITERIA, recommendPlants, buildBudgetPlan, analyseSpace, layoutDesign, alternativesFor, visionAnalyse, geminiAnalyse, geminiPlace, geminiAvailable, lightFromBrightness, type DesignCriteria, type PlanLine, type SpaceAnalysis, type Recommendation, type AreaType } from '../services/aiService';
import { getProduct, effectivePrice, isTrialEligible, productPath, designs } from '../services/productService';
import { read, write, uid } from '../services/storage';
import { track } from '../services/analytics';
import { useSeo } from '../hooks/useSeo';
import { useStore } from '../context/Store';
import { roomDataUrl } from '../lib/scenes';
import { CareLeaves, ProductImage, inr, fileToDataUrl, saveFile, Modal } from '../components/ui';
import DesignCanvas, { renderComposite, type CanvasItem } from '../components/DesignCanvas';
import Icon from '../components/Icon';

const AREAS: { v: AreaType; l: string }[] = [{ v: 'bedroom', l: 'Bedroom' }, { v: 'living-room', l: 'Living room' }, { v: 'balcony', l: 'Balcony' }, { v: 'terrace', l: 'Terrace' }, { v: 'office-desk', l: 'Desk / office' }, { v: 'hostel-room', l: 'Hostel / PG room' }, { v: 'kitchen', l: 'Kitchen' }, { v: 'garden', l: 'Garden' }, { v: 'other', l: 'Something else' }];
const STEPS = ['Your photo', 'Your space', 'Budget and style', 'Your design'];
const GROUP_LABEL = { plants: 'Plants', pots: 'Pots and stands', soil: 'Soil, pebbles and decor' };

export default function Designer() {
  useSeo({ title: 'Design My Space · AI Plant Designer and Find My Plant', description: 'Upload a photo of your room, balcony or desk. ROOTED suggests plants that suit your light, pets and budget, and shows your space designed with them.', path: '/design-my-space',
    jsonLd: { '@context': 'https://schema.org', '@type': 'Service', name: 'ROOTED AI Space Designer', provider: { '@type': 'Organization', name: 'ROOTED' }, areaServed: 'IN', description: 'Free AI plant recommendations and room visualisation within your budget.' } });
  const draft = read<{ c: DesignCriteria; photos: string[] } | null>('designer:draft', null);
  const [step, setStep] = useState(0);
  const [photos, setPhotos] = useState<string[]>(draft?.photos ?? []);
  const [consent, setConsent] = useState(false);
  const [c, setC] = useState<DesignCriteria>(draft?.c ?? DEFAULT_CRITERIA);
  const [err, setErr] = useState('');
  const [generating, setGenerating] = useState(0);
  const [aiOn, setAiOn] = useState(false);
  useEffect(() => { geminiAvailable().then(setAiOn); }, []);
  const [analysis, setAnalysis] = useState<SpaceAnalysis | null>(null);
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [lines, setLines] = useState<PlanLine[]>([]);
  const [plan, setPlan] = useState<ReturnType<typeof buildBudgetPlan> | null>(null);
  const [items, setItems] = useState<CanvasItem[]>([]);
  const [budgetDraft, setBudgetDraft] = useState(c.budget);
  const [swapFor, setSwapFor] = useState<PlanLine | null>(null);
  const [saved, setSaved] = useState(false); const [busy, setBusy] = useState(false);
  const { addToCart, toast } = useStore(); const nav = useNavigate();
  const top = useRef<HTMLDivElement>(null);
  useEffect(() => { try { write('designer:draft', { c, photos: photos.slice(0, 1) }); } catch { /* photo too large to keep: fine */ } }, [c, photos]);
  useEffect(() => { top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [step]);
  const set = <K extends keyof DesignCriteria>(k: K, v: DesignCriteria[K]) => setC((x) => ({ ...x, [k]: v }));

  const onFiles = async (files: FileList | File[] | null) => {
    if (!files) return; setErr('');
    try { const list = await Promise.all([...files].slice(0, 3).map((f) => fileToDataUrl(f, 1400, 0.82))); setPhotos((p) => [...p, ...list].slice(0, 3)); track('photo_uploaded', { where: 'designer', count: list.length }); }
    catch (e) { setErr((e as Error).message); }
  };

  async function generate(criteria = c) {
    setStep(3); setGenerating(1); setSaved(false);
    const photo = photos[0];
    const tick = (n: number) => new Promise((r) => setTimeout(() => { setGenerating(n); r(null); }, 550));
    let crit = { ...criteria };
    let a = await analyseSpace(crit, photo);
    if (photo) {
      const useGemini = await geminiAvailable();
      const v = useGemini ? await geminiAnalyse(photo) : await Promise.race([visionAnalyse(photo), new Promise<null>((r) => setTimeout(() => r(null), 1500))]);
      if (v) { a = { ...a, notes: [...a.notes, ...(v.notes ? [v.notes] : [])], floorSpace: v.floor || a.floorSpace, shelfSpace: v.shelf || a.shelfSpace }; if (crit.light === 'unsure' && v.light) { crit.light = v.light as Light; a = { ...a, apparentLight: `${{ low: 'Low light', 'bright-indirect': 'Bright, indirect light', 'bright-direct': 'Direct sun' }[v.light as Light] ?? v.light} (read from your photo)`, notes: a.notes.filter((n) => !n.startsWith('You were not sure')) }; } if (!crit.areaType && v.areaType) crit.areaType = v.areaType as AreaType; }
      else if (crit.light === 'unsure') crit.light = lightFromBrightness(a.brightness);
    }
    await tick(2);
    const r = recommendPlants(crit, 8);
    const pl = buildBudgetPlan(crit, r);
    await tick(3);
    let placed = layoutDesign(pl.lines, crit);
    if (photo) {
      // Free Gemini vision looks at the uploaded photo and says where each item should stand: floor, shelf, railing or ceiling.
      const g = await geminiPlace(photo, placed, crit);
      if (g) { placed = g.placed; if (g.note) a = { ...a, notes: [...a.notes, `Placement: ${g.note}`] }; }
    }
    setAnalysis(a); setRecs(r); setPlan(pl); setLines(pl.lines); setItems(placed.map((x) => ({ key: x.key, productId: x.productId, x: x.x, y: x.y, scale: x.scale, rot: x.rot, variantId: pl.lines.find((l) => l.key === x.key)?.variantId })));
    setBudgetDraft(crit.budget); setC(crit);
    track('design_generated', { budget: crit.budget, area: crit.areaType, items: pl.lines.length, has_photo: !!photo });
    track('recommendation_viewed', { count: r.length });
    setGenerating(0);
  }

  const total = lines.reduce((t, l) => t + l.unit * l.qty, 0);
  const remaining = c.budget - total;
  const bg = photos[0] ?? roomDataUrl(c.areaType || 'living-room');
  const onCanvas = (next: CanvasItem[]) => {
    const removed = items.filter((i) => !next.some((n) => n.key === i.key)).map((i) => i.key);
    setItems(next); if (removed.length) setLines((ls) => ls.filter((l) => !removed.includes(l.key)));
  };
  const removeLine = (key: string) => { setLines((ls) => ls.filter((l) => l.key !== key)); setItems((is) => is.filter((i) => i.key !== key)); };
  const swap = (line: PlanLine, productId: string) => {
    const p = getProduct(productId)!; const v = p.variants.find((x) => x.id === line.variantId) ?? p.variants[0];
    const unit = v ? v.price : effectivePrice(p);
    setLines((ls) => ls.map((l) => (l.key === line.key ? { ...l, productId, variantId: v?.id, unit, mode: l.mode === 'trial' && isTrialEligible(p) ? 'trial' : 'buy' } : l)));
    setItems((is) => is.map((i) => (i.key === line.key ? { ...i, productId, variantId: v?.id } : i)));
    setSwapFor(null);
  };
  const addAll = () => { lines.forEach((l) => addToCart(l.productId, { variantId: l.variantId, qty: l.qty, mode: l.mode, silent: true })); toast(`${lines.length} items added to your cart`, { label: 'View cart', to: '/cart' }); };
  const download = async (priceTags: boolean) => { setBusy(true); const { blob } = await renderComposite(bg, items, { priceTags }); await saveFile(`rooted-design-${priceTags ? 'with-prices' : 'clean'}.png`, blob); setBusy(false); };
  const save = async () => {
    setBusy(true);
    try {
      const { dataUrl } = await renderComposite(bg, items, { width: 720, jpeg: true });
      designs.add({ id: uid('d'), createdAt: new Date().toISOString(), title: `${AREAS.find((a) => a.v === c.areaType)?.l ?? 'My space'} · ${inr(c.budget)}`, budget: c.budget, total, image: dataUrl, items: items.map(({ productId, x, y, scale, rot }) => ({ productId, x, y, scale, rot })) });
      setSaved(true); toast('Saved to My Saved Designs', { label: 'View', to: '/account/designs' });
    } catch { toast('Could not save: your browser storage may be full. Download the image instead.'); }
    setBusy(false);
  };

  const canNext1 = !!c.areaType;
  return (
    <div className="container-r" ref={top}>
      <div className="pt-6 pb-4 md:pt-10">
        <p className="eyebrow">AI Space Designer · Find My Plant</p>
        <h1 className="mt-2">Design my space</h1>
        <p className="mt-3 text-lg text-charcoal/80 max-w-2xl">Show us the spot, tell us a little about it, and set one total budget. We will suggest plants that suit it and show you how it could look.</p>
      </div>
      {/* Progress */}
      <div className="mb-6" aria-label={`Step ${step + 1} of 4: ${STEPS[step]}`}>
        <div className="h-2 rounded-full bg-cream-300 overflow-hidden" role="progressbar" aria-valuemin={1} aria-valuemax={4} aria-valuenow={step + 1}><div className="h-full bg-forest transition-all duration-500" style={{ width: `${((step + 1) / 4) * 100}%` }} /></div>
        <ol className="mt-2 grid grid-cols-4 text-xs sm:text-sm">{STEPS.map((s, i) => <li key={s} className={i === step ? 'text-forest font-semibold' : i < step ? 'text-forest' : 'text-charcoal-500'}><button disabled={i > step || (i === 3 && !plan)} onClick={() => setStep(i)} className="text-left disabled:cursor-default">{i + 1}. {s}</button></li>)}</ol>
      </div>

      {step === 0 && (
        <section className="grid lg:grid-cols-[1.3fr_1fr] gap-6" aria-labelledby="s1">
          <div className="card p-5 md:p-8">
            <h2 id="s1" className="text-3xl">Upload a photo of your space</h2>
            <p className="text-charcoal/75 mt-1">A room, balcony, terrace, garden, desk or corner. Up to 3 photos; we design on the first one.</p>
            <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFiles(e.dataTransfer.files); }} className="mt-5 flex flex-col items-center justify-center gap-2 border-2 border-dashed border-sage rounded-2xl p-8 text-center cursor-pointer hover:bg-sage-100/50 focus-within:ring-2 focus-within:ring-terra">
              <Icon name="upload" className="w-10 h-10 text-forest" /><span className="font-medium">Drag and drop, or tap to choose</span><span className="text-sm text-charcoal-500">On a phone you can take a photo with your camera. JPG, PNG or WebP.</span>
              <input type="file" accept="image/*" multiple capture="environment" className="sr-only" onChange={(e) => onFiles(e.target.files)} />
            </label>
            {err && <p className="text-sm text-terra-600 mt-2" role="alert">{err}</p>}
            {photos.length > 0 && <ul className="mt-4 flex gap-3 flex-wrap">{photos.map((ph, i) => <li key={i} className="relative"><img src={ph} alt={`Your uploaded photo ${i + 1}`} className="w-28 h-24 object-cover rounded-xl" /><button onClick={() => setPhotos(photos.filter((_, j) => j !== i))} className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-white shadow grid place-items-center" aria-label={`Remove photo ${i + 1}`}><Icon name="close" className="w-4 h-4" /></button></li>)}</ul>}
            <label className="mt-5 flex gap-2 items-start text-sm"><input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} />I agree to ROOTED using my photo only to generate recommendations and designs.</label>
            <div className="mt-6 flex flex-wrap gap-3">
              <button className="btn-forest" disabled={!photos.length || !consent} onClick={() => setStep(1)}>Continue with photo</button>
              <button className="btn-outline" onClick={() => { setPhotos([]); setStep(1); }}>Skip photo and answer questions</button>
            </div>
          </div>
          <aside className="space-y-4">
            <div className="rounded-2xl bg-sage-100 p-5"><p className="font-serif text-xl text-forest">Your photo stays private</p><p className="text-sm mt-1 text-charcoal/80">{aiOn ? 'Your photo is sent to Google Gemini to read the space and place the plants. ROOTED does not store it, but on Gemini’s free plan Google may use it to improve its services, so avoid photos showing people or documents. It is used only for your recommendations and design, and you can delete it any time from Account → Privacy.' : 'In this demo your photo never leaves your browser. It is used only for your recommendations and design, and you can delete it any time from Account → Privacy.'}</p></div>
            <div className="rounded-2xl bg-white border border-cream-300 p-5"><p className="font-serif text-xl text-forest">Tips for a good photo</p><ul className="text-sm mt-2 space-y-1 list-disc pl-5"><li>Take it in daylight, from standing height.</li><li>Include the floor and the window if you can.</li><li>Clear clutter from the spot you want to fill.</li></ul></div>
          </aside>
        </section>
      )}

      {step === 1 && (
        <section className="card p-5 md:p-8" aria-labelledby="s2">
          <h2 id="s2" className="text-3xl">About your space</h2>
          <div className="mt-5 grid gap-6">
            <fieldset><legend className="label">What kind of space is it?</legend><div className="flex flex-wrap gap-2">{AREAS.map((a) => <button key={a.v} onClick={() => { set('areaType', a.v); set('placement', ['balcony', 'terrace', 'garden'].includes(a.v) ? 'outdoor' : 'indoor'); }} aria-pressed={c.areaType === a.v} className={c.areaType === a.v ? 'chip-on' : 'chip-off'}>{a.l}</button>)}</div></fieldset>
            <fieldset><legend className="label">How much light does it get?</legend><div className="grid sm:grid-cols-4 gap-2">{([['bright-direct', 'Bright, direct sun', 'Sun falls on the spot for a few hours'], ['bright-indirect', 'Bright, no direct sun', 'Bright room, sun does not touch the spot'], ['low', 'Low light', 'Dim corner or far from the window'], ['unsure', 'Not sure', 'We will estimate and ask if needed']] as const).map(([v, l, d]) => <button key={v} onClick={() => set('light', v)} aria-pressed={c.light === v} className={`text-left p-3 rounded-xl border ${c.light === v ? 'border-forest bg-forest-50' : 'border-cream-300 bg-white'}`}><span className="font-medium block">{l}</span><span className="text-xs text-charcoal-500">{d}</span></button>)}</div></fieldset>
            <div className="grid sm:grid-cols-3 gap-4">
              <label className="text-sm font-medium">Window direction (optional)<select className="input mt-1" value={c.windowDir} onChange={(e) => set('windowDir', e.target.value)}><option value="not-sure">Not sure</option>{['North', 'East', 'South', 'West'].map((d) => <option key={d} value={d.toLowerCase()}>{d}</option>)}</select></label>
              <label className="text-sm font-medium">Approximate size<select className="input mt-1" value={c.size} onChange={(e) => set('size', e.target.value as DesignCriteria['size'])}><option value="small">Small (a corner, desk or sill)</option><option value="medium">Medium (a room wall or small balcony)</option><option value="large">Large (a whole room or terrace)</option></select></label>
              <fieldset><legend className="text-sm font-medium">Indoor or outdoor</legend><div className="flex gap-2 mt-1">{(['indoor', 'outdoor'] as const).map((v) => <button key={v} onClick={() => set('placement', v)} aria-pressed={c.placement === v} className={c.placement === v ? 'chip-on' : 'chip-off'}>{v === 'indoor' ? 'Indoor' : 'Outdoor'}</button>)}</div></fieldset>
            </div>
            <fieldset><legend className="label">Who else lives there?</legend><div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2"><input type="checkbox" checked={c.pets} onChange={(e) => set('pets', e.target.checked)} />Pets</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={c.children} onChange={(e) => set('children', e.target.checked)} />Young children</label>
            </div>{(c.pets || c.children) && <p className="text-sm text-forest mt-1">We will only suggest pet-safe plants and organic care products.</p>}</fieldset>
          </div>
          <div className="mt-8 flex justify-between"><button className="btn-ghost" onClick={() => setStep(0)}>Back</button><button className="btn-forest" disabled={!canNext1} onClick={() => setStep(2)}>Continue</button></div>
          {!canNext1 && <p className="text-sm text-charcoal-500 text-right mt-2">Choose the kind of space to continue.</p>}
        </section>
      )}

      {step === 2 && (
        <section className="card p-5 md:p-8" aria-labelledby="s3">
          <h2 id="s3" className="text-3xl">Budget and style</h2>
          <div className="mt-5">
            <label htmlFor="budget" className="label">Total budget for the whole area</label>
            <p className="text-sm text-charcoal-500 -mt-0.5 mb-2">Covers plants, pots, stands, stones, decor and soil together.</p>
            <div className="flex items-center gap-4"><input id="budget" type="range" min={500} max={50000} step={500} value={Math.min(50000, c.budget)} onChange={(e) => set('budget', Number(e.target.value))} className="flex-1 accent-forest h-2" aria-valuetext={inr(c.budget)} />
              <div className="relative w-36"><span className="absolute left-3 top-1/2 -translate-y-1/2">₹</span><label className="sr-only" htmlFor="budget-num">Budget in rupees</label><input id="budget-num" inputMode="numeric" className="input pl-7" value={c.budget} onChange={(e) => set('budget', Number(e.target.value.replace(/\D/g, '')) || 0)} onBlur={() => { set('budget', Math.max(500, c.budget)); track('budget_set', { budget: c.budget }); }} /></div></div>
            <div className="flex flex-wrap gap-2 mt-2">{[1500, 3000, 8000, 15000, 25000, 50000].map((b) => <button key={b} onClick={() => { set('budget', b); track('budget_set', { budget: b }); }} className={c.budget === b ? 'chip-on' : 'chip-off'}>{inr(b)}{b === 50000 ? '+' : ''}</button>)}</div>
          </div>
          <div className="mt-6 grid sm:grid-cols-2 gap-6">
            <fieldset><legend className="label">How much care are you happy to give?</legend><div className="flex flex-wrap gap-2">{([[1, 'Minimal'], [2, 'A little each week'], [3, 'I enjoy it']] as const).map(([v, l]) => <button key={v} onClick={() => set('maintenance', v)} aria-pressed={c.maintenance === v} className={c.maintenance === v ? 'chip-on' : 'chip-off'}>{l}</button>)}</div></fieldset>
            <fieldset><legend className="label">Your experience</legend><div className="flex flex-wrap gap-2">{([['beginner', 'Beginner'], ['some', 'Some experience'], ['expert', 'Confident']] as const).map(([v, l]) => <button key={v} onClick={() => set('experience', v)} aria-pressed={c.experience === v} className={c.experience === v ? 'chip-on' : 'chip-off'}>{l}</button>)}</div></fieldset>
            <fieldset><legend className="label">Style</legend><div className="flex flex-wrap gap-2">{(['minimal', 'boho', 'modern', 'classic'] as const).map((v) => <button key={v} onClick={() => set('style', v)} aria-pressed={c.style === v} className={`${c.style === v ? 'chip-on' : 'chip-off'} capitalize`}>{v}</button>)}</div></fieldset>
            <fieldset><legend className="label">Include accessories?</legend><div className="flex flex-wrap gap-x-4 gap-y-2">{(Object.keys(c.accessories) as (keyof DesignCriteria['accessories'])[]).map((k) => <label key={k} className="flex items-center gap-2 capitalize"><input type="checkbox" checked={c.accessories[k]} onChange={(e) => set('accessories', { ...c.accessories, [k]: e.target.checked })} />{k === 'turf' ? 'Grass carpet' : k}</label>)}</div></fieldset>
            <label className="flex items-center gap-3 p-4 rounded-xl border border-cream-300 bg-white sm:col-span-2"><input type="checkbox" checked={c.includeTrial} onChange={(e) => set('includeTrial', e.target.checked)} /><span><b>Include trial plants</b><span className="block text-sm text-charcoal-500">Where available, try plants at home for 7 days before you pay in full (up to 3).</span></span></label>
          </div>
          <p className="mt-6 text-sm text-charcoal-500">ROOTED sells natural plants only.</p>
          <div className="mt-6 flex justify-between"><button className="btn-ghost" onClick={() => setStep(1)}>Back</button><button className="btn-primary" onClick={() => { track('budget_set', { budget: c.budget }); generate(); }}><Icon name="sparkle" />Design my space</button></div>
        </section>
      )}

      {step === 3 && generating > 0 && (
        <section className="card p-10 text-center" aria-live="polite" aria-busy="true">
          <div className="mx-auto w-16 h-16 rounded-full border-4 border-sage border-t-forest animate-spin motion-reduce:animate-none" />
          <p className="mt-5 font-serif text-2xl text-forest">{['', 'Looking at your space…', 'Choosing plants that suit it…', 'Placing them within your budget…'][generating]}</p>
          <ul className="mt-4 text-sm text-charcoal-500 space-y-1">{['Reading light and space', 'Matching plants to your answers', 'Building your budget plan'].map((t, i) => <li key={t} className={i < generating ? 'text-forest' : ''}>{i < generating - 1 ? '✓ ' : ''}{t}</li>)}</ul>
        </section>
      )}

      {step === 3 && !generating && plan && analysis && (
        <div className="space-y-8">
          {/* a) analysis + honesty */}
          <section className="grid lg:grid-cols-[1fr_1fr] gap-5">
            <div className="card p-5">
              <h2 className="text-2xl">Your space analysis</h2>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-charcoal-500">Area type</dt><dd className="font-medium">{analysis.areaType}</dd></div>
                <div><dt className="text-charcoal-500">Apparent light</dt><dd className="font-medium">{analysis.apparentLight}</dd></div>
                <div><dt className="text-charcoal-500">Floor space</dt><dd className="font-medium">{analysis.floorSpace}</dd></div>
                <div><dt className="text-charcoal-500">Shelf space</dt><dd className="font-medium">{analysis.shelfSpace}</dd></div>
              </dl>
              {analysis.notes.map((n) => <p key={n} className="mt-3 text-sm bg-cream-200/70 rounded-xl p-3 flex gap-2"><Icon name="info" className="w-4 h-4 mt-0.5 shrink-0" />{n}</p>)}
            </div>
            {analysis.needsMoreInfo.length > 0 || c.light === 'unsure' ? (
              <div className="rounded-2xl bg-terra-50 border border-terra/20 p-5">
                <h2 className="text-2xl">I need a little more information</h2>
                <p className="text-sm mt-1">These picks are a first guess. Answer this and I will refine them.</p>
                <p className="mt-3 font-medium">Does direct sunlight fall on this spot at any time of day?</p>
                <div className="mt-2 flex flex-wrap gap-2">{([['bright-direct', 'Yes, for a few hours'], ['bright-indirect', 'Bright, but no direct sun'], ['low', 'No, it is fairly dim']] as const).map(([v, l]) => <button key={v} className="chip-off" onClick={() => generate({ ...c, light: v })}>{l}</button>)}</div>
              </div>
            ) : (
              <div className="rounded-2xl bg-sage-100 p-5">
                <h2 className="text-2xl">Suggested arrangement</h2>
                <ul className="mt-2 text-sm space-y-2 list-disc pl-5">
                  <li>Put the tallest plant in the back corner{c.areaType === 'living-room' ? ' beside the sofa' : ''} to frame the space.</li>
                  <li>Group smaller plants in odd numbers (3 or 5) at different heights{lines.some((l) => getProduct(l.productId)?.category === 'iron-stands') ? ' on the stand' : ''}.</li>
                  <li>{c.light === 'low' ? 'Keep the plants that like more light nearest the window, and rotate them every two weeks.' : c.light === 'bright-direct' ? 'Keep leafy plants slightly back from the harshest afternoon sun.' : 'Bright indirect spots suit most leafy plants. Avoid placing them right against the glass.'}</li>
                  <li>{c.pets || c.children ? 'Hanging and raised plants stay out of reach of curious pets and kids.' : 'Use saucers under every pot to protect floors.'}</li>
                </ul>
              </div>
            )}
          </section>

          {/* d/e/f) design image + side list */}
          <section className="grid lg:grid-cols-[1.6fr_1fr] gap-6" aria-labelledby="design-h">
            <div>
              <div className="flex flex-wrap items-end justify-between gap-2"><h2 id="design-h" className="text-3xl">Your space, designed</h2><span className="badge bg-cream-200 text-charcoal">AR preview – coming soon</span></div>
              <p className="text-xs text-charcoal-500 mt-1 mb-3">Preview made by placing real ROOTED product images on {photos[0] ? 'your photo' : 'a sample room'}. Real plants may look slightly different.{!photos[0] && ' Shown on a sample room because you skipped the photo.'}</p>
              <DesignCanvas bg={bg} items={items} onChange={onCanvas} hotspots label="Your space with recommended plants and accessories" />
              <div className="mt-4 flex flex-wrap gap-2">
                <button className="btn-outline btn-sm" disabled={busy} onClick={() => download(false)}><Icon name="download" className="w-4 h-4" />Download</button>
                <button className="btn-outline btn-sm" disabled={busy} onClick={() => download(true)}><Icon name="download" className="w-4 h-4" />Download with price tags</button>
                <button className="btn-outline btn-sm" disabled={busy || saved} onClick={save}><Icon name="heart" className="w-4 h-4" />{saved ? 'Saved' : 'Save to My Saved Designs'}</button>
                <button className="btn-ghost btn-sm" onClick={() => { setStep(0); }}><Icon name="camera" className="w-4 h-4" />Change photo</button>
              </div>
            </div>
            <aside className="card p-5 h-fit lg:sticky lg:top-28" aria-label="Items in your design">
              <h3 className="text-2xl">In this design</h3>
              <ul className="mt-3 divide-y divide-cream-300 max-h-[360px] overflow-y-auto">{items.map((it) => { const p = getProduct(it.productId); const l = lines.find((x) => x.key === it.key); return p && l && <li key={it.key} className="py-2 flex items-center gap-2 text-sm"><span className="w-2.5 h-2.5 rounded-full bg-terra shrink-0" /><ProductImage product={p} className="w-10 h-10 rounded-lg overflow-hidden shrink-0" /><Link to={productPath(p)} className="flex-1 hover:underline line-clamp-1">{p.name}</Link><span>{inr(l.unit * l.qty)}</span></li>; })}</ul>
              <p className="mt-2 text-xs text-charcoal-500">Plus {lines.length - items.length} items not shown in the picture (pots, soil, compost).</p>
              <BudgetBar total={total} budget={c.budget} />
              <div className="mt-4 border-t border-cream-300 pt-4">
                <label htmlFor="rebudget" className="label">Change budget</label>
                <div className="flex gap-2"><input id="rebudget" type="range" min={500} max={50000} step={500} value={budgetDraft} onChange={(e) => setBudgetDraft(Number(e.target.value))} className="flex-1 accent-forest" aria-valuetext={inr(budgetDraft)} /><span className="w-20 text-right font-medium">{inr(budgetDraft)}</span></div>
                <button className="btn-forest w-full mt-3" onClick={() => { track('budget_set', { budget: budgetDraft }); generate({ ...c, budget: budgetDraft }); }}><Icon name="refresh" className="w-4 h-4" />Regenerate</button>
              </div>
              <button className="btn-primary w-full mt-2" onClick={addAll} disabled={!lines.length}>Add all to cart · {inr(total)}</button>
            </aside>
          </section>

          {/* c) budget plan */}
          <section className="card p-5 md:p-6" aria-labelledby="plan-h">
            <div className="flex flex-wrap items-end justify-between gap-3"><h2 id="plan-h" className="text-3xl">Budget plan</h2><p className="text-sm text-charcoal-500">Plants ~60% · Pots and stands ~25% · Soil and decor ~15%</p></div>
            {plan.tooSmall && <div className="mt-4 rounded-xl bg-terra-50 p-4 text-sm"><b>Honest note:</b> {inr(c.budget)} is tight for a {c.size} {(c.areaType || 'space').replace('-', ' ')}. Below is a <b>starter version</b> that fits; the “Upgrade later” list shows what to add when you are ready. A full look usually needs around {inr(plan.minimum)}.</div>}
            <div className="mt-4"><BudgetBar total={total} budget={c.budget} big /></div>
            {(['plants', 'pots', 'soil'] as const).map((g) => { const ls = lines.filter((l) => l.group === g); if (!ls.length) return null; return (
              <div key={g} className="mt-6"><h3 className="text-xl flex justify-between"><span>{GROUP_LABEL[g]}</span><span className="font-sans text-base font-medium">{inr(ls.reduce((t, l) => t + l.unit * l.qty, 0))}</span></h3>
                <ul className="mt-2 divide-y divide-cream-300">{ls.map((l) => { const p = getProduct(l.productId); if (!p) return null; return (
                  <li key={l.key} className="py-3 flex flex-wrap items-center gap-3">
                    <ProductImage product={p} className="w-14 h-14 rounded-lg overflow-hidden" />
                    <div className="flex-1 min-w-[160px]"><Link to={productPath(p)} className="font-medium hover:underline">{p.name}</Link><p className="text-xs text-charcoal-500">{p.variants.find((v) => v.id === l.variantId)?.label}{l.qty > 1 ? ` · ${l.qty} pcs` : ''}{l.mode === 'trial' && <span className="badge bg-forest text-cream ml-1">Try at home</span>}</p></div>
                    <span className="font-medium w-20 text-right">{inr(l.unit * l.qty)}</span>
                    <div className="flex gap-1"><button className="btn-ghost btn-sm" onClick={() => setSwapFor(l)}>Swap item</button><button className="btn-ghost btn-sm" onClick={() => removeLine(l.key)} aria-label={`Remove ${p.name}`}><Icon name="trash" className="w-4 h-4" /></button></div>
                  </li>); })}</ul></div>); })}
            {plan.upgradeLater.length > 0 && (
              <details className="mt-6 rounded-xl bg-cream-200/60 p-4"><summary className="cursor-pointer font-medium">Upgrade later ({plan.upgradeLater.length} ideas)</summary>
                <ul className="mt-3 grid sm:grid-cols-2 gap-2">{plan.upgradeLater.map((u) => { const p = getProduct(u.productId); return p && <li key={u.key} className="flex items-center gap-2 text-sm bg-white rounded-lg p-2"><ProductImage product={p} className="w-10 h-10 rounded overflow-hidden" /><span className="flex-1">{p.name}</span><span>{inr(u.unit)}</span><button className="btn-ghost btn-sm" onClick={() => { setLines((ls) => [...ls, { ...u, key: uid('l') }]); }}>Add</button></li>; })}</ul></details>
            )}
            <div className="mt-6 flex flex-wrap justify-between items-center gap-3"><p className="text-sm text-charcoal-500">Trial plants are charged as a refundable deposit at checkout; the budget counts their full price.</p><button className="btn-primary" onClick={addAll}>Add all to cart</button></div>
          </section>

          {/* b) recommended plants */}
          <section aria-labelledby="rec-h">
            <h2 id="rec-h" className="text-3xl">Recommended plants</h2>
            <p className="text-charcoal/75 mt-1">Ranked for your light, space, care comfort{c.pets || c.children ? ', and pets or children' : ''}.</p>
            {recs.length === 0 ? <p className="mt-4 card p-5">I could not find plants that match all of your answers. Try allowing a little more care, or a brighter spot.</p> : (
              <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">{recs.map(({ product: p, reason }) => (
                <article key={p.id} className="card overflow-hidden flex flex-col">
                  <Link to={productPath(p)}><ProductImage product={p} className="aspect-square" /></Link>
                  <div className="p-4 flex-1 flex flex-col gap-2">
                    <div className="flex flex-wrap gap-1">{p.plant?.petSafe && <span className="badge bg-sage-100 text-forest">Pet-safe</span>}<span className="badge bg-cream-200 text-charcoal">Real plant</span>{isTrialEligible(p) && <span className="badge bg-forest text-cream">Trial available</span>}</div>
                    <Link to={productPath(p)} className="font-medium hover:underline">{p.name}</Link>
                    <p className="text-sm text-charcoal/80"><b className="font-medium">Why this suits your space:</b> {reason}</p>
                    <div className="flex items-center justify-between text-xs text-charcoal-500"><CareLeaves level={p.plant!.maintenance} /><span>{{ low: 'Low light', 'bright-indirect': 'Bright indirect', 'bright-direct': 'Direct sun' }[p.plant!.light]}</span></div>
                    <div className="mt-auto pt-2 flex items-center justify-between gap-2"><span className="font-semibold">{inr(effectivePrice(p))}</span><div className="flex gap-1">{isTrialEligible(p) && <button className="btn-outline btn-sm" onClick={() => nav(productPath(p))}>Try at home</button>}<button className="btn-forest btn-sm" onClick={() => addToCart(p.id)}>Add to cart</button></div></div>
                  </div>
                </article>))}</div>
            )}
          </section>

          {/* g) matching pots */}
          <section aria-labelledby="pots-h">
            <h2 id="pots-h" className="text-3xl">Matching pots</h2>
            <div className="mt-4 scroll-x">{['ceramic-pot-matte-white-6', 'ceramic-pot-sage-green-8', 'terracotta-pot-classic-6', 'ceramic-pot-charcoal-ribbed-10', 'self-watering-pot-white-7', 'macrame-plant-hanger', 'cement-planter-grey-12'].map((s) => getProduct(s)).filter(Boolean).map((p) => (
              <div key={p!.id} className="w-44 card overflow-hidden"><ProductImage product={p!} className="aspect-square" /><div className="p-3"><p className="text-sm font-medium line-clamp-1">{p!.name}</p><div className="flex items-center justify-between mt-1"><span className="text-sm">{inr(effectivePrice(p!))}</span><button className="btn-ghost btn-sm" onClick={() => addToCart(p!.id)} aria-label={`Add ${p!.name}`}><Icon name="plus" className="w-4 h-4" /></button></div></div></div>))}</div>
          </section>
          <p className="text-center text-sm text-charcoal-500">Want help setting it up? <Link to="/services/book-a-gardener" className="underline">Book a gardener for a balcony or room setup</Link>.</p>
        </div>
      )}

      <Modal open={!!swapFor} onClose={() => setSwapFor(null)} title="Swap item">
        {swapFor && <ul className="grid gap-2">{alternativesFor(swapFor, c, lines.map((l) => l.productId)).map((p) => { const v = p.variants.find((x) => x.id === swapFor.variantId) ?? p.variants[0]; const price = v ? v.price : effectivePrice(p); return (
          <li key={p.id}><button className="w-full flex items-center gap-3 p-2 rounded-xl border border-cream-300 bg-white hover:border-forest text-left" onClick={() => swap(swapFor, p.id)}><ProductImage product={p} className="w-14 h-14 rounded-lg overflow-hidden" /><span className="flex-1"><span className="block font-medium">{p.name}</span><span className="text-xs text-charcoal-500">{v?.label}</span></span><span className="text-sm">{inr(price)} <span className={price - swapFor.unit > 0 ? 'text-terra-600' : 'text-forest'}>({price - swapFor.unit >= 0 ? '+' : '−'}{inr(Math.abs(price - swapFor.unit))})</span></span></button></li>); })}</ul>}
      </Modal>
    </div>
  );
}

function BudgetBar({ total, budget, big = false }: { total: number; budget: number; big?: boolean }) {
  const pct = Math.min(100, (total / budget) * 100); const over = total > budget;
  return (
    <div className={big ? '' : 'mt-4'}>
      <div className="flex justify-between text-sm"><span>Spent <b>{inr(total)}</b></span><span className={over ? 'text-terra-600 font-medium' : ''}>{over ? `Over by ${inr(total - budget)}` : `Remaining ${inr(budget - total)}`}</span></div>
      <div className={`${big ? 'h-3' : 'h-2'} rounded-full bg-cream-300 mt-1 overflow-hidden`} role="progressbar" aria-label="Budget used" aria-valuemin={0} aria-valuemax={budget} aria-valuenow={total} aria-valuetext={`${inr(total)} of ${inr(budget)}`}><div className={`h-full transition-all ${over ? 'bg-terra' : 'bg-forest'}`} style={{ width: pct + '%' }} /></div>
      <p className="text-xs text-charcoal-500 mt-1">Budget {inr(budget)}</p>
    </div>
  );
}
