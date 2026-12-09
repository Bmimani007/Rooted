import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Product, Review } from '../types';
import { getProduct, getAllProducts, effectivePrice, isTrialEligible, isChemical, productPath, productReviews, reviews as reviewStore, trials , photoCredit } from '../services/productService';
import { catLabel, FAMILY_META, spaceLabel } from '../data/catalog';
import { checkPincode, MAX_ACTIVE_TRIALS, FREE_DELIVERY_MIN } from '../data/content';
import { useSeo, breadcrumbLd, SITE_URL } from '../hooks/useSeo';
import { useStore } from '../context/Store';
import { track } from '../services/analytics';
import { uid } from '../services/storage';
import { artDataUrl } from '../lib/art';
import { roomDataUrl } from '../lib/scenes';
import { Badges, Breadcrumbs, CareLeaves, Modal, Price, ProductCard, ProductImage, Qty, Stars, Tabs, inr, fileToDataUrl, saveFile, DemoNote } from '../components/ui';
import DesignCanvas, { renderComposite, type CanvasItem } from '../components/DesignCanvas';
import Icon from '../components/Icon';
import NotFound from './NotFound';

const LIGHT_LABEL = { low: 'Low to medium light', 'bright-indirect': 'Bright indirect light', 'bright-direct': 'Direct sun (4–6 hours)' };
const WATER_LABEL = { low: 'Every 10–15 days', medium: 'Once or twice a week', high: 'Every 2–3 days' };

export default function ProductPage() {
  const { slug } = useParams();
  const p = slug ? getProduct(slug) : undefined;
  if (!p || p.status !== 'published') return <NotFound />;
  return <ProductView key={p.id} p={p} />;
}

function ProductView({ p }: { p: Product }) {
  const { addToCart, toggleWish, wishlist, user, toast } = useStore();
  const nav = useNavigate();
  const [variant, setVariant] = useState(p.variants[0]?.id);
  const [qty, setQty] = useState(1);
  const [pot, setPot] = useState('');
  const [tab, setTab] = useState('overview');
  const [img, setImg] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  const [preview, setPreview] = useState(false);
  const [trialOpen, setTrialOpen] = useState(false);
  const [pin, setPin] = useState(''); const [pinRes, setPinRes] = useState<ReturnType<typeof checkPincode> | null>(null);
  const famLabel = p.family === 'bundle' ? 'Bundles' : FAMILY_META[p.family].label;
  const famPath = p.family === 'bundle' ? '/shop/bundles' : FAMILY_META[p.family].path;
  const crumbs = [{ name: 'Home', path: '/' }, { name: famLabel, path: famPath }, ...(p.family !== 'bundle' ? [{ name: catLabel(p.category, p.family), path: `${famPath}/${p.category}` }] : []), { name: p.name, path: productPath(p) }];
  const revs = productReviews(p.id);
  const price = effectivePrice(p, variant);
  useSeo({
    title: `${p.name}${p.family === 'plant' ? ' Plant' : ''} · Buy Online in India`, description: `${p.shortDescription} ${inr(price)}. ${p.family === 'plant' ? 'Healthy-plant guarantee, protective packaging' : 'Fast delivery'}${isTrialEligible(p) ? ', try at home available' : ''}.`, path: productPath(p), type: 'product',
    jsonLd: [breadcrumbLd(crumbs), { '@context': 'https://schema.org', '@type': 'Product', name: p.name, sku: p.sku, description: p.description, image: SITE_URL + `/images/${p.slug}.webp`, brand: { '@type': 'Brand', name: p.brand ?? 'ROOTED' }, category: catLabel(p.category, p.family),
      offers: { '@type': 'Offer', priceCurrency: 'INR', price: effectivePrice(p), availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', url: SITE_URL + productPath(p) },
      ...(p.reviewCount ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating, reviewCount: p.reviewCount } } : {}) }],
  });

  const all = getAllProducts();
  const pots = all.filter((x) => x.category === 'pots-planters' && x.stock > 0 && !x.accessory?.kind?.includes('hanging')).slice(0, 6);
  const fbt = useMemo(() => {
    const slugs = p.family === 'plant' ? [p.plant?.water === 'low' ? 'succulent-and-cactus-mix-2-kg' : 'premium-potting-mix-5-kg', 'vermicompost-5-kg', 'cold-pressed-neem-oil-250-ml'] : p.family === 'seed' ? ['cocopeat-brick-650-g-pack-of-3', 'plastic-nursery-pots-pack-of-10', 'vermicompost-5-kg'] : isChemical(p) ? ['garden-gloves', p.accessory?.organicAlternative || 'cold-pressed-neem-oil-250-ml'] : ['premium-potting-mix-5-kg', 'snake-plant-laurentii'];
    return slugs.map((s) => getProduct(s)).filter((x): x is Product => !!x && x.id !== p.id && x.status === 'published');
  }, [p.id]);
  const look = all.filter((x) => ['iron-stands', 'stones-pebbles', 'garden-decor'].includes(x.category) && !isChemical(x)).slice(p.name.length % 6, (p.name.length % 6) + 4);
  const similar = all.filter((x) => x.id !== p.id && x.family === p.family && (x.category === p.category || x.subcategories.some((s) => p.subcategories.includes(s)))).slice(0, 8);
  const images = p.images.length ? p.images : [];
  const gallery = images.length ? [...images.map((src, i) => ({ src, i })), ...(p.family === 'plant' ? [{ src: 'scene', i: images.length }] : [])] : [{ src: '', i: 0 }, { src: 'scene', i: 1 }];
  const credit = photoCredit(p);
  const wished = wishlist.includes(p.id);

  const buy = (now = false) => {
    addToCart(p.id, { variantId: variant, qty, silent: now });
    if (pot) addToCart(pot, { silent: true });
    if (now) { track('checkout_started', { source: 'buy_now' }); nav('/checkout'); }
  };

  return (
    <div className="container-r">
      <Breadcrumbs items={crumbs} />
      <div className="grid lg:grid-cols-2 gap-8 lg:gap-12">
        {/* Gallery */}
        <div>
          <div className="relative rounded-2xl overflow-hidden card aspect-square cursor-zoom-in" onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }} onMouseLeave={() => setZoom(null)}>
            <div className="absolute inset-0 transition-transform duration-200" style={zoom ? { transform: 'scale(1.8)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}>
              {gallery[img]?.src === 'scene' ? (
                <div className="relative w-full h-full"><img src={roomDataUrl(p.plant?.placement === 'outdoor' ? 'balcony' : p.plant?.spaces.includes('bedroom') ? 'bedroom' : p.family === 'seed' ? 'kitchen' : 'living-room')} alt="" className="absolute inset-0 w-full h-full object-cover" /><img src={artDataUrl(p.art, p.id)} alt={`${p.name} styled in a room`} className="absolute left-1/2 bottom-[4%] -translate-x-1/2 w-[48%] drop-shadow-lg" /></div>
              ) : <ProductImage product={p} index={gallery[img]?.i ?? 0} className="w-full h-full" />}
            </div>
            <div className="absolute left-3 top-3"><Badges p={p} /></div>
          </div>
          <div className="mt-3 flex gap-2">
            {gallery.map((g, i) => <button key={i} onClick={() => setImg(i)} className={`w-20 h-20 rounded-xl overflow-hidden border-2 ${img === i ? 'border-terra' : 'border-transparent'}`} aria-label={`Show image ${i + 1}`} aria-pressed={img === i}>{g.src === 'scene' ? <img src={roomDataUrl('living-room')} alt="" className="w-full h-full object-cover" /> : <ProductImage product={p} index={g.i} className="w-full h-full" />}</button>)}
          </div>
          {credit && gallery[img]?.src !== 'scene' && <p className="mt-2 text-xs text-charcoal-500">Photo: {credit.artist}, <a href={credit.page} target="_blank" rel="noopener noreferrer" className="underline">{credit.license}</a>, via Wikimedia Commons. {p.family === 'seed' ? 'Shows the grown plant, not the packet.' : p.family === 'accessory' ? 'Representative photo; the product may look different.' : 'Your plant will be similar in size to the variant you choose.'}</p>}
          {gallery[img]?.src === 'scene' && <p className="mt-2 text-xs text-charcoal-500">Illustration of how it could look in a room.</p>}
          {p.family !== 'seed' && <button onClick={() => { setPreview(true); track('preview_used', { product_id: p.id }); }} className="btn-outline mt-4 w-full"><Icon name="camera" />Preview in your space</button>}
        </div>

        {/* Buy box */}
        <div>
          <p className="text-sm text-charcoal-500">{catLabel(p.category, p.family)}{p.brand ? ` · ${p.brand}` : ''}</p>
          <h1 className="mt-1 text-4xl md:text-5xl">{p.name}</h1>
          {p.plant && <p className="italic text-charcoal-500 mt-1">{p.plant.botanicalName}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-3">{p.rating > 0 && <a href="#reviews" onClick={(e) => { e.preventDefault(); setTab('reviews'); document.getElementById('product-tabs')?.scrollIntoView({ behavior: 'smooth' }); }} className="flex items-center gap-2"><Stars value={p.rating} /><span className="text-sm underline text-charcoal-500">{p.reviewCount} reviews</span></a>}<span className={`text-sm ${p.stock === 0 ? 'text-terra-600' : p.stock < 8 ? 'text-terra-600' : 'text-forest'}`}>{p.stock === 0 ? 'Out of stock' : p.stock < 8 ? `Only ${p.stock} left` : 'In stock'}</span></div>
          <p className="mt-4 text-3xl"><Price p={p} variantId={variant} /></p>
          {p.bundle && <p className="text-sm text-forest mt-1">You save {inr(p.bundle.compareAt - p.price)} compared with buying separately.</p>}
          <p className="mt-4 text-charcoal/85">{p.shortDescription}</p>

          {p.plant && (
            <dl className="mt-5 grid grid-cols-3 gap-2 text-sm">
              <div className="bg-white rounded-xl p-3 border border-cream-300"><dt className="text-charcoal-500 flex items-center gap-1"><Icon name="sun" className="w-4 h-4" />Light</dt><dd className="font-medium mt-0.5">{LIGHT_LABEL[p.plant.light]}</dd></div>
              <div className="bg-white rounded-xl p-3 border border-cream-300"><dt className="text-charcoal-500 flex items-center gap-1"><Icon name="drop" className="w-4 h-4" />Water</dt><dd className="font-medium mt-0.5">{WATER_LABEL[p.plant.water]}</dd></div>
              <div className="bg-white rounded-xl p-3 border border-cream-300"><dt className="text-charcoal-500">Care</dt><dd className="mt-0.5"><CareLeaves level={p.plant.maintenance} /></dd></div>
            </dl>
          )}
          {isChemical(p) && <SafetyPanel p={p} compact />}

          {p.variants.length > 0 && (
            <fieldset className="mt-6"><legend className="label">Size</legend>
              <div className="flex flex-wrap gap-2">{p.variants.map((v) => <button key={v.id} onClick={() => setVariant(v.id)} aria-pressed={variant === v.id} className={`${variant === v.id ? 'chip-on' : 'chip-off'} min-h-[44px]`}>{v.label} · {inr(v.price)}</button>)}</div>
            </fieldset>
          )}
          {p.family === 'plant' && (
            <div className="mt-5"><label htmlFor="pot" className="label">Add a pot (optional)</label>
              <select id="pot" className="input" value={pot} onChange={(e) => setPot(e.target.value)}><option value="">Nursery pot only</option>{pots.map((x) => <option key={x.id} value={x.id}>{x.name} (+{inr(effectivePrice(x))})</option>)}</select>
            </div>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Qty value={qty} onChange={(n) => setQty(Math.max(1, Math.min(20, n)))} label="Quantity" />
            <button className="btn-primary flex-1 min-w-[150px]" disabled={p.stock === 0} onClick={() => buy(false)}><Icon name="cart" />Add to cart</button>
            <button className="btn-forest flex-1 min-w-[120px]" disabled={p.stock === 0} onClick={() => buy(true)}>Buy now</button>
            <button onClick={() => toggleWish(p.id)} className="btn-outline px-3" aria-pressed={wished} aria-label={wished ? 'Remove from wishlist' : 'Add to wishlist'}><Icon name="heart" className={wished ? 'fill-terra text-terra' : ''} /></button>
          </div>
          {isTrialEligible(p) && (
            <div className="mt-4 rounded-2xl bg-forest-50 border border-forest/15 p-4 flex flex-wrap items-center justify-between gap-3">
              <div><p className="font-medium text-forest">Try at home for {p.plant!.trialDays} days</p><p className="text-sm text-charcoal/75">Pay a {inr(p.plant!.trialDeposit)} refundable deposit now. Keep it and pay the rest, or we pick it up free.</p></div>
              <button className="btn-forest" onClick={() => setTrialOpen(true)}>Try at home</button>
            </div>
          )}
          <div className="mt-5 card p-4">
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setPinRes(checkPincode(pin)); }}>
              <label htmlFor="pin" className="sr-only">Delivery pincode</label>
              <input id="pin" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} placeholder="Enter pincode for delivery date" className="input" /><button className="btn-outline">Check</button>
            </form>
            {pinRes && <p className="text-sm mt-2" role="status">{pinRes.valid ? <>Delivery by <b>{new Date(Date.now() + pinRes.days * 864e5).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</b>{pinRes.city ? ` to ${pinRes.city}` : ''}. {price >= FREE_DELIVERY_MIN ? 'Free delivery.' : 'Free delivery above ₹999.'}</> : 'Please enter a valid 6-digit pincode.'}</p>}
            <ul className="mt-3 grid sm:grid-cols-3 gap-2 text-xs text-charcoal/80"><li className="flex gap-1.5"><Icon name="box" className="w-4 h-4 text-forest" />Protective packaging</li><li className="flex gap-1.5"><Icon name="shield" className="w-4 h-4 text-forest" />Healthy-plant guarantee</li><li className="flex gap-1.5"><Icon name="truck" className="w-4 h-4 text-forest" />Free above ₹999</li></ul>
          </div>
          {p.plant && <RightForMe p={p} />}
        </div>
      </div>

      {p.bundle && (
        <section className="mt-12"><h2>What’s in the kit</h2><p className="text-charcoal/75 mt-1">For: {p.bundle.audience}</p>
          <ul className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">{p.bundle.items.map((it) => { const x = getProduct(it.productId); return x && <li key={it.productId} className="card p-3 flex items-center gap-3"><ProductImage product={x} className="w-16 h-16 rounded-xl overflow-hidden" /><div><Link to={productPath(x)} className="font-medium hover:underline">{x.name}</Link><p className="text-sm text-charcoal-500">{it.qty} × {inr(effectivePrice(x))}</p></div></li>; })}</ul>
        </section>
      )}

      {/* Tabs */}
      <section id="product-tabs" className="mt-14 scroll-mt-28">
        <Tabs id="pt" active={tab} onChange={setTab} tabs={[{ id: 'overview', label: 'Overview' }, { id: 'guide', label: p.family === 'seed' ? 'Grow guide' : p.accessory && p.accessory.nature !== 'neutral' ? 'Usage and safety' : p.family === 'plant' ? 'Care guide' : 'Details' }, { id: 'delivery', label: 'Delivery and returns' }, { id: 'reviews', label: `Reviews (${revs.length})` }]} />
        <div role="tabpanel" aria-labelledby={`pt-${tab}`} className="py-6 max-w-3xl">
          {tab === 'overview' && <div className="prose-r">{p.description.split('\n\n').map((t, i) => <p key={i}>{t}</p>)}{p.plant && <p>Good for: {p.plant.spaces.map(spaceLabel).join(', ')}.</p>}{p.accessory && <p>Material: {p.accessory.material}. {p.accessory.dimensions && `Size: ${p.accessory.dimensions}.`} {p.accessory.colour && `Colour: ${p.accessory.colour}.`}</p>}</div>}
          {tab === 'guide' && p.plant && <dl className="grid sm:grid-cols-2 gap-4">{Object.entries(p.plant.care).filter(([, v]) => v).map(([k, v]) => <div key={k} className="card p-4"><dt className="font-serif text-xl text-forest capitalize">{k}</dt><dd className="mt-1 text-charcoal/85">{v}</dd></div>)}<div className="sm:col-span-2 text-sm"><Link className="underline text-forest" to="/care">Have a question? Ask the Care Assistant.</Link></div></dl>}
          {tab === 'guide' && p.seed && (
            <div><dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">{[['Germination', `${p.seed.germinationDays} days`], ['Sowing season (India)', p.seed.sowingSeason], ['Sunlight', p.seed.sunlight], ['Pot or ground', { pot: 'Pots and grow bags', ground: 'Ground or raised bed', both: 'Pot or ground' }[p.seed.suitability]], ['Seeds per packet', p.seed.seedsPerPacket ? String(p.seed.seedsPerPacket) : 'Sold by weight'], ['Difficulty', p.seed.difficulty]].map(([k, v]) => <div key={k} className="card p-3"><dt className="text-charcoal-500">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
              <h3 className="mt-6 text-2xl">Grow guide</h3><ol className="mt-2 space-y-2 list-decimal pl-5">{p.seed.growGuide.map((s, i) => <li key={i}>{s}</li>)}</ol></div>
          )}
          {tab === 'guide' && p.accessory && (p.accessory.nature !== 'neutral' ? <div><h3 className="text-2xl">How to use</h3><p className="mt-2">{p.accessory.usage}</p><SafetyPanel p={p} /></div> : <p>Material: {p.accessory.material}. Size: {p.accessory.dimensions}. {p.accessory.colour && `Colour: ${p.accessory.colour}.`} Wipe clean with a damp cloth.</p>)}
          {tab === 'guide' && p.bundle && <p>Each kit ships with a printed setup card. Plants arrive in nursery pots so you can settle them in before repotting.</p>}
          {tab === 'delivery' && <div className="prose-r"><p>Delivered in 1–3 days in Hyderabad, Bengaluru and Pune, and 4–7 days elsewhere. Free delivery on orders above ₹999, otherwise ₹79.</p><p>Plants travel upright in ventilated boxes with protective packaging. If anything arrives damaged, send a photo within 48 hours and we will replace or refund it. <Link to="/policies/returns" className="underline">Returns and replacements</Link></p>{isTrialEligible(p) && <p>This plant is part of the <Link className="underline" to="/policies/trial">trial program</Link>.</p>}</div>}
          {tab === 'reviews' && <Reviews p={p} revs={revs} canWrite={!!user} onWritten={() => toast('Thanks! Your review will appear after a quick check.')} />}
        </div>
      </section>

      {fbt.length > 0 && <Rail title="Frequently bought together" items={fbt} />}
      {p.family === 'plant' && <Rail title="Complete the look" items={[...pots.slice(0, 2), ...look].slice(0, 4)} />}
      <Rail title="You may also like" items={similar} />

      <PreviewModal open={preview} onClose={() => setPreview(false)} p={p} />
      <TrialModal open={trialOpen} onClose={() => setTrialOpen(false)} p={p} variant={variant} />
    </div>
  );
}

function Rail({ title, items }: { title: string; items: Product[] }) {
  if (!items.length) return null;
  return <section className="mt-12"><h2>{title}</h2><div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">{items.slice(0, 4).map((x) => <ProductCard key={x.id} p={x} compact />)}</div></section>;
}

export function SafetyPanel({ p, compact = false }: { p: Product; compact?: boolean }) {
  const alt = p.accessory?.organicAlternative ? getProduct(p.accessory.organicAlternative) : undefined;
  return (
    <div className={`mt-5 rounded-2xl border-2 border-[#E9C46A] bg-[#FFF8E1] p-4 ${compact ? '' : 'mt-6'}`} role="note" aria-label="Safety information">
      <p className="font-semibold flex items-center gap-2 text-[#6B4A00]"><Icon name="alert" />Handle with care</p>
      <p className="mt-1 text-sm">{p.accessory?.safety}</p>
      {!compact && <ul className="mt-2 text-sm list-disc pl-5 space-y-0.5"><li>Dosage: follow the label exactly; never add extra.</li><li>Wear gloves; wash hands after use.</li><li>Keep away from children and pets; store locked, in the original pack.</li><li>Not recommended for homes with pets or children unless used as directed.</li></ul>}
      {alt && <p className="mt-2 text-sm">Organic alternative: <Link to={productPath(alt)} className="underline font-medium">{alt.name}</Link> ({inr(effectivePrice(alt))})</p>}
    </div>
  );
}

function RightForMe({ p }: { p: Product }) {
  const [light, setLight] = useState(''); const [exp, setExp] = useState('');
  const verdict = useMemo(() => {
    if (!light || !exp || !p.plant) return null;
    const rank = { low: 0, 'bright-indirect': 1, 'bright-direct': 2 } as const;
    const need = rank[p.plant.light], have = rank[light as keyof typeof rank];
    const tooHard = exp === 'beginner' && p.plant.maintenance === 3;
    if (have < need) return { ok: false, text: `Probably not. ${p.name} wants ${LIGHT_LABEL[p.plant.light].toLowerCase()}, so it may struggle in your spot. Try the Space Designer for better matches.` };
    if (have > need && p.plant.light !== 'bright-direct' && have === 2) return { ok: false, text: 'Close, but direct sun may scorch its leaves. Place it a little back from the window or behind a sheer curtain.' };
    if (tooHard) return { ok: false, text: 'It can work, but this one needs regular attention. If you are new to plants, consider an easier option first, or try it at home.' };
    return { ok: true, text: `Yes, this looks like a good match for your light and experience.` };
  }, [light, exp]);
  return (
    <div className="mt-5 card p-4">
      <p className="font-serif text-xl text-forest">Is this right for my space?</p>
      <div className="mt-2 grid sm:grid-cols-2 gap-2">
        <label className="text-sm">Light where it will live<select className="input mt-1" value={light} onChange={(e) => setLight(e.target.value)}><option value="">Choose…</option><option value="low">Fairly dim</option><option value="bright-indirect">Bright, no direct sun</option><option value="bright-direct">Direct sun part of the day</option></select></label>
        <label className="text-sm">Your experience<select className="input mt-1" value={exp} onChange={(e) => setExp(e.target.value)}><option value="">Choose…</option><option value="beginner">Beginner</option><option value="some">Some experience</option><option value="expert">Confident</option></select></label>
      </div>
      {verdict && <p className={`mt-3 text-sm rounded-xl p-3 ${verdict.ok ? 'bg-sage-100' : 'bg-terra-50'}`} role="status">{verdict.text}</p>}
    </div>
  );
}

function Reviews({ p, revs, canWrite, onWritten }: { p: Product; revs: Review[]; canWrite: boolean; onWritten: () => void }) {
  const [form, setForm] = useState(false); const [rating, setRating] = useState(5); const [title, setTitle] = useState(''); const [body, setBody] = useState(''); const [photos, setPhotos] = useState<string[]>([]); const [voted, setVoted] = useState<string[]>([]); const [err, setErr] = useState('');
  const dist = [5, 4, 3, 2, 1].map((s) => revs.filter((r) => r.rating === s).length);
  const avg = revs.length ? revs.reduce((t, r) => t + r.rating, 0) / revs.length : p.rating;
  return (
    <div id="reviews">
      <div className="grid sm:grid-cols-[200px_1fr] gap-6 items-center">
        <div className="text-center"><p className="font-serif text-6xl text-forest">{avg.toFixed(1)}</p><Stars value={avg} label={false} /><p className="text-sm text-charcoal-500 mt-1">{p.reviewCount} ratings · {revs.length} written</p></div>
        <div className="space-y-1">{dist.map((n, i) => <div key={i} className="flex items-center gap-2 text-sm"><span className="w-6">{5 - i}★</span><div className="flex-1 h-2 rounded-full bg-cream-300 overflow-hidden"><div className="h-full bg-terra" style={{ width: `${revs.length ? (n / revs.length) * 100 : 0}%` }} /></div><span className="w-6 text-right text-charcoal-500">{n}</span></div>)}</div>
      </div>
      <div className="mt-6">{canWrite ? <button className="btn-outline" onClick={() => setForm(!form)}>Write a review</button> : <p className="text-sm"><Link to="/login" className="underline">Sign in</Link> to write a review.</p>}</div>
      {form && (
        <form className="mt-4 card p-5 space-y-3" onSubmit={(e) => { e.preventDefault(); if (title.trim().length < 3 || body.trim().length < 10) return setErr('Please add a short title and at least a sentence about your experience.');
          reviewStore.add({ id: uid('r'), productId: p.id, author: 'You', rating, title, body, date: new Date().toISOString(), helpful: 0, photos, status: 'pending', verified: false }); track('review_submitted', { product_id: p.id, rating }); setForm(false); setTitle(''); setBody(''); setPhotos([]); onWritten(); }}>
          <fieldset><legend className="label">Your rating</legend><div className="flex gap-1">{[1, 2, 3, 4, 5].map((s) => <button type="button" key={s} onClick={() => setRating(s)} aria-label={`${s} star${s > 1 ? 's' : ''}`} aria-pressed={rating === s} className={s <= rating ? 'text-terra' : 'text-cream-300'}><Icon name="star" className="w-8 h-8" /></button>)}</div></fieldset>
          <div><label className="label" htmlFor="rt">Title</label><input id="rt" className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div><label className="label" htmlFor="rb">Your review</label><textarea id="rb" className="input min-h-[100px] py-2" value={body} onChange={(e) => setBody(e.target.value)} /></div>
          <div><label className="label" htmlFor="rp">Add photos (optional)</label><input id="rp" type="file" accept="image/*" multiple onChange={async (e) => { const fs = [...(e.target.files ?? [])].slice(0, 3); setPhotos(await Promise.all(fs.map((f) => fileToDataUrl(f, 600, 0.7)))); }} />{photos.length > 0 && <div className="flex gap-2 mt-2">{photos.map((ph, i) => <img key={i} src={ph} alt={`Review photo ${i + 1}`} className="w-16 h-16 rounded-lg object-cover" />)}</div>}</div>
          {err && <p className="text-sm text-terra-600" role="alert">{err}</p>}
          <p className="text-xs text-charcoal-500">Reviews are checked by our team before they appear (usually within a day).</p>
          <button className="btn-primary">Submit review</button>
        </form>
      )}
      <ul className="mt-6 divide-y divide-cream-300">
        {revs.length === 0 && <li className="py-6 text-charcoal-500">No written reviews yet. Be the first to share how it’s doing.</li>}
        {revs.map((r) => (
          <li key={r.id} className="py-5">
            <div className="flex items-center gap-2"><Stars value={r.rating} size="w-4 h-4" label={false} /><p className="font-medium">{r.title}</p></div>
            <p className="text-xs text-charcoal-500 mt-1">{r.author} · {new Date(r.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}{r.verified && ' · Verified purchase'}</p>
            <p className="mt-2 text-charcoal/85">{r.body}</p>
            {r.photos.length > 0 && <div className="flex gap-2 mt-2">{r.photos.map((ph, i) => <img key={i} src={ph} alt={`Customer photo ${i + 1}`} className="w-20 h-20 rounded-lg object-cover" />)}</div>}
            <button className="mt-2 text-sm text-charcoal-500 hover:text-forest inline-flex items-center gap-1 disabled:opacity-60" disabled={voted.includes(r.id)} onClick={() => { reviewStore.update(r.id, { helpful: r.helpful + 1 }); setVoted([...voted, r.id]); }}>Helpful ({r.helpful + (voted.includes(r.id) ? 0 : 0)})</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PreviewModal({ open, onClose, p }: { open: boolean; onClose: () => void; p: Product }) {
  const [photo, setPhoto] = useState<string | null>(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const [items, setItems] = useState<CanvasItem[]>([{ key: 'a', productId: p.id, x: 50, y: 92, scale: 1.4, rot: 0 }]);
  const bg = photo ?? roomDataUrl(p.plant?.placement === 'outdoor' ? 'balcony' : 'living-room');
  return (
    <Modal open={open} onClose={onClose} title="Preview in your space" wide>
      <div className="grid md:grid-cols-[1fr_240px] gap-5">
        <DesignCanvas bg={bg} items={items} onChange={setItems} label={`Preview of ${p.name} in your space`} />
        <div className="space-y-3">
          <label className="btn-outline w-full cursor-pointer"><Icon name="upload" />{photo ? 'Change photo' : 'Upload your photo'}<input type="file" accept="image/*" capture="environment" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { setErr(''); setPhoto(await fileToDataUrl(f)); track('photo_uploaded', { where: 'preview' }); } catch (x) { setErr((x as Error).message); } }} /></label>
          {photo && <button className="btn-ghost w-full" onClick={() => setPhoto(null)}>Use sample room</button>}
          {err && <p className="text-sm text-terra-600" role="alert">{err}</p>}
          <button className="btn-outline w-full" onClick={() => setItems([...items, { key: uid('i'), productId: p.id, x: 30 + Math.random() * 40, y: 90, scale: 1, rot: 0 }])}><Icon name="plus" />Add another</button>
          <button className="btn-forest w-full" disabled={busy} onClick={async () => { setBusy(true); const { blob } = await renderComposite(bg, items, { priceTags: false }); await saveFile(`rooted-preview-${p.slug}.png`, blob); setBusy(false); }}><Icon name="download" />Download image</button>
          <p className="text-xs text-charcoal-500">Your photo stays in this browser and is used only for this preview. AI-generated visualisation; real plants may look slightly different.</p>
          <p className="text-xs badge bg-cream-200 text-charcoal">AR preview – coming soon</p>
        </div>
      </div>
    </Modal>
  );
}

function TrialModal({ open, onClose, p, variant }: { open: boolean; onClose: () => void; p: Product; variant?: string }) {
  const { addToCart, user, cart } = useStore(); const nav = useNavigate();
  const [pin, setPin] = useState(''); const [agree, setAgree] = useState(false); const [err, setErr] = useState('');
  const active = trials.all().filter((t) => (!user || t.email === user.email) && ['Requested', 'Delivered', 'Return requested'].includes(t.status)).length + cart.filter((l) => l.mode === 'trial').length;
  const res = pin.length === 6 ? checkPincode(pin) : null;
  if (!p.plant) return null;
  const full = effectivePrice(p, variant);
  return (
    <Modal open={open} onClose={onClose} title="Try at home">
      <div className="flex gap-3 items-center"><ProductImage product={p} className="w-20 h-20 rounded-xl overflow-hidden" /><div><p className="font-medium">{p.name}</p><p className="text-sm text-charcoal-500">{p.variants.find((v) => v.id === variant)?.label}</p></div></div>
      <ol className="mt-4 space-y-2 text-sm">
        <li><b>1. Pay a refundable deposit of {inr(p.plant.trialDeposit)}</b> (demo, no real charge).</li>
        <li><b>2. Live with it for {p.plant.trialDays} days.</b> You can see “Day X of {p.plant.trialDays}” in My Trials. No reminders or notifications.</li>
        <li><b>3. Decide any time:</b> keep it and pay {inr(full - p.plant.trialDeposit)}, or request a free pickup and get your deposit back in 5–7 days.</li>
      </ol>
      <p className="mt-3 text-sm text-charcoal-500">You can have up to {MAX_ACTIVE_TRIALS} trial plants at once. You have {active} active or in your cart.</p>
      <div className="mt-4"><label className="label" htmlFor="tpin">Delivery pincode</label><input id="tpin" inputMode="numeric" maxLength={6} className="input" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} placeholder="e.g. 500081" />
        {res && <p className="text-sm mt-1">{res.valid ? (res.gardener ? `Trial available in ${res.city}. Delivery in about ${res.days} days.` : 'Trials are available in Hyderabad, Bengaluru and Pune for now. You can still buy this plant.') : 'Please enter a valid pincode.'}</p>}</div>
      <label className="mt-4 flex gap-2 text-sm"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1" />I have read the <Link to="/policies/trial" className="underline" onClick={onClose}>trial rules</Link>: the plant should be alive and reasonably cared for if I return it.</label>
      {err && <p className="text-sm text-terra-600 mt-2" role="alert">{err}</p>}
      <button className="btn-primary w-full mt-5" onClick={() => {
        if (active >= MAX_ACTIVE_TRIALS) return setErr(`You already have ${MAX_ACTIVE_TRIALS} trial plants. Decide on one in My Trials first.`);
        if (!res?.valid || !res.gardener) return setErr('Please enter a pincode in Hyderabad, Bengaluru or Pune.');
        if (!agree) return setErr('Please confirm you have read the trial rules.');
        addToCart(p.id, { variantId: variant, mode: 'trial', silent: true }); onClose(); nav('/checkout');
      }}>Continue to address and deposit</button>
      <div className="mt-3 text-center"><DemoNote /></div>
    </Modal>
  );
}
