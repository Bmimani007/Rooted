import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MANUALS } from '../data/care';
import { collectionPlants, getProduct, productPath } from '../services/productService';
import { uid } from '../services/storage';
import { useSeo, breadcrumbLd } from '../hooks/useSeo';
import { useStore } from '../context/Store';
import CareChat from '../components/CareChat';
import { Breadcrumbs, Empty, ProductImage, Tabs, fileToDataUrl } from '../components/ui';
import Icon from '../components/Icon';
import NotFound from './NotFound';

export default function Care() {
  const { slug } = useParams();
  if (slug) return <ManualPage slug={slug} />;
  return <CareHome />;
}

function CareHome() {
  useSeo({ title: 'Plant Care Assistant · Free Plant Doctor Chat', description: 'Ask about yellow leaves, pests, watering or repotting, or get plant suggestions for your space. Free, honest plant care help for Indian homes, plus printable care manuals.', path: '/care' });
  const [tab, setTab] = useState('chat'); const [ask, setAsk] = useState<string | undefined>();
  return (
    <div className="container-r">
      <div className="pt-6 pb-4 md:pt-10"><p className="eyebrow">Plant Care</p><h1 className="mt-2">Plant Care Assistant</h1><p className="mt-3 text-lg text-charcoal/80 max-w-2xl">Help when you ask, not constant notifications. Describe what you see, upload a photo, or ask for a plant suggestion.</p></div>
      <Tabs id="care" active={tab} onChange={setTab} tabs={[{ id: 'chat', label: 'Ask the assistant' }, { id: 'manuals', label: 'Care Manuals' }, { id: 'collection', label: 'My Plant Collection' }]} />
      <div className="py-6" role="tabpanel">
        {tab === 'chat' && (
          <div className="grid lg:grid-cols-[1fr_300px] gap-6">
            <div className="card h-[70vh] min-h-[520px] flex flex-col overflow-hidden"><CareChat key={ask ?? 'chat'} seedQuestion={ask} /></div>
            <aside className="space-y-4">
              <div className="rounded-2xl bg-sage-100 p-5"><p className="font-serif text-xl text-forest">What I can help with</p><ul className="mt-2 text-sm space-y-1 list-disc pl-5"><li>Leaf problems, pests and drooping</li><li>Watering, light, soil and feeding</li><li>When and how to repot</li><li>Plant suggestions with prices</li></ul></div>
              <div className="rounded-2xl bg-white border border-cream-300 p-5"><p className="font-serif text-xl text-forest">Need hands-on help?</p><p className="text-sm mt-1">A ROOTED gardener can visit for a plant-health check-up from ₹399.</p><Link to="/services/book-a-gardener" className="btn-primary btn-sm mt-3">Book a Gardener</Link></div>
              <p className="text-xs text-charcoal-500">AI guidance is not a substitute for an expert. We’ll tell you when you need one. We never send reminders or push notifications.</p>
            </aside>
          </div>
        )}
        {tab === 'manuals' && <Manuals />}
        {tab === 'collection' && <Collection onAsk={(q) => { setAsk(q); setTab('chat'); }} />}
      </div>
    </div>
  );
}

function Manuals() {
  const [q, setQ] = useState('');
  const list = MANUALS.filter((m) => (m.plant + m.intro).toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <label htmlFor="mq" className="sr-only">Search care manuals</label>
      <input id="mq" className="input max-w-md" placeholder="Search manuals, e.g. tulsi" value={q} onChange={(e) => setQ(e.target.value)} />
      {list.length === 0 ? <div className="mt-6"><Empty title="No manual yet" text="Ask the assistant instead, it covers many more plants." /></div> : (
        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{list.map((m) => { const p = getProduct(m.productSlug); return (
          <Link key={m.slug} to={`/care/manuals/${m.slug}`} className="card p-4 flex gap-4 hover:shadow-lift">{p && <ProductImage product={p} className="w-20 h-20 rounded-xl overflow-hidden shrink-0" />}<span><span className="font-serif text-2xl text-forest block">{m.plant}</span><span className="text-sm text-charcoal/75 line-clamp-2">{m.intro}</span></span></Link>); })}</div>
      )}
    </div>
  );
}

function ManualPage({ slug }: { slug: string }) {
  const m = MANUALS.find((x) => x.slug === slug);
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Plant Care', path: '/care' }, { name: m ? `${m.plant} care` : 'Manual', path: `/care/manuals/${slug}` }];
  useSeo({ title: m ? `${m.plant} Care Guide: Watering, Light, Soil and Repotting` : 'Care manual', description: m ? `${m.intro} A printable ${m.plant.toLowerCase()} care manual for Indian homes.` : '', path: `/care/manuals/${slug}`, jsonLd: breadcrumbLd(crumbs) });
  const nav = useNavigate(); const { setCareOpen } = useStore();
  if (!m) return <NotFound />;
  const p = getProduct(m.productSlug);
  return (
    <div className="container-r max-w-3xl">
      <Breadcrumbs items={crumbs} />
      <article className="pb-10">
        <h1>{m.plant} care manual</h1>
        <p className="mt-3 text-lg text-charcoal/80">{m.intro}</p>
        <div className="mt-4 flex flex-wrap gap-2 no-print"><button className="btn-outline btn-sm" onClick={() => window.print()}><Icon name="print" className="w-4 h-4" />Print</button>{p && <Link to={productPath(p)} className="btn-ghost btn-sm">Shop {m.plant}</Link>}<button className="btn-ghost btn-sm" onClick={() => setCareOpen(true)}>Ask about this plant</button></div>
        <div className="mt-8 grid gap-4">{m.sections.map((s) => <section key={s.title} className="card p-5"><h2 className="text-2xl">{s.title}</h2><p className="mt-1 text-charcoal/85">{s.text}</p></section>)}</div>
        <p className="mt-6 text-sm text-charcoal-500">These are general guidelines for Indian homes. Every space is different; check the soil before you water. <button className="underline" onClick={() => nav('/care')}>Ask the Care Assistant</button> if something looks wrong.</p>
      </article>
    </div>
  );
}

export function Collection({ onAsk }: { onAsk?: (q: string) => void }) {
  const items = collectionPlants.all();
  const [name, setName] = useState(''); const [date, setDate] = useState(new Date().toISOString().slice(0, 10)); const [photo, setPhoto] = useState<string>(); const [err, setErr] = useState('');
  const manualFor = (n: string) => MANUALS.find((m) => n.toLowerCase().includes(m.plant.toLowerCase().split(' ')[0].toLowerCase()) || n.toLowerCase().includes(m.slug.split('-')[0]));
  return (
    <div className="grid lg:grid-cols-[1fr_320px] gap-6">
      <div>
        <p className="text-sm text-charcoal/80">ROOTED purchases appear here only if you said yes at checkout. Add any other plant by hand. Nothing here triggers reminders.</p>
        {items.length === 0 ? <div className="mt-4"><Empty title="Your collection is empty" text="Add a plant you own to get its care manual and ask questions about it." /></div> : (
          <ul className="mt-4 grid sm:grid-cols-2 gap-4">{items.map((c) => { const p = c.productId ? getProduct(c.productId) : undefined; const man = manualFor(c.name); return (
            <li key={c.id} className="card p-4 flex gap-3">
              {c.photo ? <img src={c.photo} alt={c.name} className="w-20 h-20 rounded-xl object-cover" /> : p ? <ProductImage product={p} className="w-20 h-20 rounded-xl overflow-hidden" /> : <div className="w-20 h-20 rounded-xl bg-sage-100 grid place-items-center"><Icon name="leaf" className="w-8 h-8 text-forest" /></div>}
              <div className="flex-1 min-w-0"><p className="font-medium">{c.name}</p><p className="text-xs text-charcoal-500">{c.source === 'rooted' ? 'Bought from ROOTED' : 'Added by you'} · since {new Date(c.addedOn).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-sm">{man && <Link to={`/care/manuals/${man.slug}`} className="underline text-forest">Care manual</Link>}{onAsk && <button className="underline text-forest" onClick={() => onAsk(`How do I care for my ${c.name}?`)}>Ask about this plant</button>}<button className="underline text-charcoal-500" onClick={() => collectionPlants.remove(c.id)}>Remove</button></div></div>
            </li>); })}</ul>
        )}
      </div>
      <form className="card p-5 h-fit space-y-3" onSubmit={(e) => { e.preventDefault(); if (name.trim().length < 2) return setErr('Please enter the plant’s name.'); collectionPlants.add({ id: uid('c'), name: name.trim(), photo, addedOn: new Date(date).toISOString(), source: 'manual' }); setName(''); setPhoto(undefined); setErr(''); }}>
        <h2 className="text-2xl">Add a plant</h2>
        <div><label className="label" htmlFor="cn">Plant name</label><input id="cn" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Money plant in the kitchen" /></div>
        <div><label className="label" htmlFor="cd">Since</label><input id="cd" type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label className="label" htmlFor="cp">Photo (optional)</label><input id="cp" type="file" accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setPhoto(await fileToDataUrl(f, 500, 0.7)); }} /></div>
        {err && <p className="text-sm text-terra-600" role="alert">{err}</p>}
        <button className="btn-forest w-full">Add to collection</button>
      </form>
    </div>
  );
}
