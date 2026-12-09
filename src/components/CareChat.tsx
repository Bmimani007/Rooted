import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { ChatMessage } from '../types';
import { read, write, uid } from '../services/storage';
import { careReply, careReplyLLM, careReplyGemini, geminiAvailable, llm } from '../services/aiService';
import { getProduct, effectivePrice, productPath } from '../services/productService';
import { QUICK_PROMPTS, MANUALS } from '../data/care';
import { track } from '../services/analytics';
import { useStore } from '../context/Store';
import Icon from './Icon';
import { ProductImage, inr, fileToDataUrl } from './ui';

const WELCOME: ChatMessage = { id: 'w', role: 'assistant', text: 'Hi, I’m ROOTED’s Plant Care Assistant. Tell me what’s happening with your plant, upload a photo, or ask me to suggest a plant for your space.' };

function renderBold(t: string) { return t.split(/\*\*(.+?)\*\*/g).map((s, i) => (i % 2 ? <b key={i}>{s}</b> : s)); }

export default function CareChat({ compact = false, seedQuestion }: { compact?: boolean; seedQuestion?: string }) {
  const [msgs, setMsgs] = useState<ChatMessage[]>(() => read<ChatMessage[]>('chat', [WELCOME]));
  const [text, setText] = useState(''); const [photo, setPhoto] = useState<string | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const [llmOn, setLlmOn] = useState(false); const [hint, setHint] = useState(''); const [llmAvail, setLlmAvail] = useState(false); const [gemini, setGemini] = useState(false);
  const { addToCart, setCareOpen } = useStore();
  const end = useRef<HTMLDivElement>(null); const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => { geminiAvailable().then((g) => { setGemini(g); if (!g) llm().then((s) => setLlmAvail(!!s)); }); }, []);
  useEffect(() => { write('chat', msgs.slice(-60)); end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs]);
  const asked = useRef(false);
  useEffect(() => { if (seedQuestion && !asked.current) { asked.current = true; send(seedQuestion); } }, [seedQuestion]);

  async function send(q: string, img: string | null = photo) {
    const question = q.trim(); if (!question && !img) return;
    const user: ChatMessage = { id: uid('m'), role: 'user', text: question || 'Here is a photo of my plant.', image: img ?? undefined };
    const hist = [...msgs, user]; setMsgs(hist); setHint(''); setText(''); setPhoto(null); setBusy(true);
    track('care_assistant_used', { has_photo: !!img, mode: gemini ? 'gemini' : llmOn ? 'llm' : 'rules' });
    let reply = null;
    if (gemini) reply = await careReplyGemini(user.text, msgs, img ?? undefined);
    if (!reply && llmOn) { try { const blob = img ? await (await fetch(img)).blob() : undefined; reply = await careReplyLLM(user.text, msgs, blob); } catch { reply = null; } }
    if (!reply) { await new Promise((r) => setTimeout(r, 450)); reply = careReply(question || '', msgs, !!img); }
    const a: ChatMessage = { id: uid('m'), role: 'assistant', text: reply.text, productIds: reply.productIds, checklist: reply.checklist, causes: reply.causes, expert: reply.expert, offerGardener: reply.offerGardener };
    (a as ChatMessage & { followUps?: string[]; manualSlug?: string }).followUps = reply.followUps;
    (a as ChatMessage & { manualSlug?: string }).manualSlug = reply.manualSlug;
    setMsgs([...hist, a]); setBusy(false);
  }
  const onFile = async (f?: File) => { if (!f) return; setErr(''); try { setPhoto(await fileToDataUrl(f, 900, 0.75)); track('photo_uploaded', { where: 'care' }); } catch (e) { setErr((e as Error).message); } };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <div className={`flex-1 overflow-y-auto ${compact ? 'p-3' : 'p-4 md:p-6'} space-y-4`} aria-live="polite" aria-busy={busy}>
        {msgs.map((m) => { const x = m as ChatMessage & { followUps?: string[]; manualSlug?: string }; return (
          <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[92%] rounded-2xl px-4 py-3 ${m.role === 'user' ? 'bg-forest text-cream rounded-br-md' : 'bg-white border border-cream-300 rounded-bl-md'}`}>
              {m.image && <img src={m.image} alt="Plant photo you uploaded" className="rounded-xl mb-2 max-h-48" />}
              <p className="whitespace-pre-line">{renderBold(m.text)}</p>
              {m.causes && m.causes.length > 0 && (
                <div className="mt-3"><p className="text-sm font-semibold text-forest">Possible causes</p>
                  <ol className="mt-1 space-y-1">{m.causes.map((c, i) => <li key={i} className="text-sm flex gap-2"><span className={`badge shrink-0 ${c.likelihood === 'Most likely' ? 'bg-terra text-white' : c.likelihood === 'Possible' ? 'bg-sage-100 text-forest' : 'bg-cream-200 text-charcoal'}`}>{c.likelihood}</span><span>{c.cause}</span></li>)}</ol></div>
              )}
              {m.checklist && m.checklist.length > 0 && (
                <div className="mt-3"><p className="text-sm font-semibold text-forest">Next steps</p><ul className="mt-1 space-y-1">{m.checklist.map((s, i) => <li key={i} className="text-sm flex gap-2"><Icon name="check" className="w-4 h-4 mt-0.5 text-forest shrink-0" />{s}</li>)}</ul></div>
              )}
              {m.productIds && m.productIds.length > 0 && (
                <div className="mt-3 grid gap-2">{m.productIds.map((id) => { const p = getProduct(id); if (!p) return null; return (
                  <div key={id} className="flex items-center gap-3 rounded-xl border border-cream-300 bg-cream/60 p-2">
                    <ProductImage product={p} className="w-14 h-14 rounded-lg overflow-hidden shrink-0" />
                    <div className="flex-1 min-w-0"><Link to={productPath(p)} onClick={() => setCareOpen(false)} className="text-sm font-medium hover:underline line-clamp-1">{p.name}</Link><p className="text-xs text-charcoal-500">{inr(effectivePrice(p))}{p.plant?.petSafe ? ' · Pet-safe' : ''}{p.accessory?.nature === 'organic' ? ' · Organic' : ''}</p></div>
                    <button className="btn-sm btn bg-forest text-cream" onClick={() => addToCart(id)} aria-label={`Add ${p.name} to cart`}>Add</button>
                  </div>); })}</div>
              )}
              {m.expert && <p className="mt-3 text-sm bg-terra-50 rounded-xl p-3"><b>When to get an expert:</b> {m.expert}</p>}
              {m.offerGardener && <Link to="/services/book-a-gardener" onClick={() => setCareOpen(false)} className="btn-primary btn-sm mt-3">Book a Gardener</Link>}
              {x.manualSlug && <Link to={`/care/manuals/${x.manualSlug}`} onClick={() => setCareOpen(false)} className="mt-3 inline-flex items-center gap-1 text-sm text-forest underline">Read the {MANUALS.find((mm) => mm.slug === x.manualSlug)?.plant} care manual<Icon name="arrow" className="w-4 h-4" /></Link>}
              {x.followUps && x.followUps.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{x.followUps.map((f) => <button key={f} onClick={() => { if (f.trim().endsWith('?')) { setHint(f); document.getElementById(compact ? 'care-q-w' : 'care-q')?.focus(); } else send(f); }} className="chip-off text-xs text-left">{f}</button>)}</div>}
            </div>
          </div>); })}
        {busy && <div className="flex"><div className="bg-white border border-cream-300 rounded-2xl px-4 py-3 text-sm text-charcoal-500">Thinking about your plant…</div></div>}
        <div ref={end} />
      </div>
      <div className={`border-t border-cream-300 bg-white/70 ${compact ? 'p-3' : 'p-4'}`}>
        <div className="flex gap-1.5 overflow-x-auto pb-2 -mx-1 px-1">{QUICK_PROMPTS.map((q) => <button key={q} onClick={() => send(q)} className="chip-off text-xs shrink-0" disabled={busy}>{q}</button>)}</div>
        {photo && <div className="flex items-center gap-2 mb-2"><img src={photo} alt="Photo ready to send" className="w-12 h-12 rounded-lg object-cover" /><button className="text-sm underline" onClick={() => setPhoto(null)}>Remove photo</button></div>}
        {err && <p className="text-sm text-terra-600 mb-2" role="alert">{err}</p>}
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); send(text); }}>
          <input ref={fileRef} type="file" accept="image/*" capture="environment" className="sr-only" id={compact ? 'care-file-w' : 'care-file'} onChange={(e) => onFile(e.target.files?.[0])} />
          <label htmlFor={compact ? 'care-file-w' : 'care-file'} className="w-11 h-11 shrink-0 rounded-xl border border-charcoal/20 bg-white grid place-items-center cursor-pointer hover:bg-cream-200" title="Upload a plant photo"><Icon name="camera" /><span className="sr-only">Upload a plant photo</span></label>
          <label htmlFor={compact ? 'care-q-w' : 'care-q'} className="sr-only">Your question</label>
          <input id={compact ? 'care-q-w' : 'care-q'} value={text} onChange={(e) => setText(e.target.value)} placeholder={hint || 'e.g. Plant for a dark bedroom under ₹500'} className="input" />
          <button className="btn-primary px-4" disabled={busy || (!text.trim() && !photo)} aria-label="Send"><Icon name="arrow" /></button>
        </form>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-charcoal-500">AI guidance is not a substitute for an expert. We’ll tell you when you need one.{gemini ? ' Questions and photos are sent to Google Gemini (free plan), so please don’t share personal details.' : ''}</p>
          <div className="flex items-center gap-3">
            {gemini && <span className="text-[11px] text-charcoal-500">Answers by Gemini</span>}
            {llmAvail && !gemini && <label className="text-[11px] inline-flex items-center gap-1"><input type="checkbox" checked={llmOn} onChange={(e) => setLlmOn(e.target.checked)} />Smarter answers (Claude)</label>}
            {msgs.length > 1 && <button className="text-[11px] underline text-charcoal-500" onClick={() => setMsgs([WELCOME])}>Clear chat</button>}
          </div>
        </div>
      </div>
    </div>
  );
}
