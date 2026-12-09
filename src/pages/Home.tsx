import { Link, useNavigate } from 'react-router-dom';
import { useMemo, useState } from 'react';
import { useSeo } from '../hooks/useSeo';
import { getAllProducts, getProduct, posts, articles, productPath , photoUrl, photoForArt, smallPhoto } from '../services/productService';
import { SPACES, FAMILY_META } from '../data/catalog';
import { artDataUrl } from '../lib/art';
import { roomDataUrl } from '../lib/scenes';
import { ProductCard, Reveal, inr, Stars, ProductImage } from '../components/ui';
import Icon from '../components/Icon';

function HeroScene() {
  const hero = photoUrl('hero');
  if (hero) return (
    <div className="relative aspect-[4/3] rounded-[20px] overflow-hidden shadow-lift">
      <img src={hero} srcSet={`${smallPhoto(hero)} 600w, ${hero} 1200w`} sizes="(min-width: 1024px) 50vw, 100vw" alt="Bright living room filled with indoor plants" className="absolute inset-0 w-full h-full object-cover" fetchPriority="high" />
      <div className="absolute left-3 bottom-3 right-3 sm:right-auto bg-white/95 rounded-xl px-3 py-2 text-sm shadow-soft flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-terra" />Living room · bright indirect · budget ₹8,000</div>
    </div>
  );
  const items = [
    { s: 'monstera-deliciosa', x: 6, y: 50, w: 30 }, { s: 'areca-palm', x: 74, y: 40, w: 28 },
    { s: 'pothos-hanging-basket', x: 38, y: -4, w: 20 }, { s: 'snake-plant-laurentii', x: 30, y: 62, w: 16 }, { s: 'peace-lily', x: 58, y: 64, w: 16 },
  ];
  return (
    <div className="relative aspect-[4/3] rounded-[20px] overflow-hidden shadow-lift" role="img" aria-label="Illustration of a bright living room with a monstera, areca palm, snake plant, peace lily and a hanging money plant">
      <img src={roomDataUrl('living-room')} alt="" className="absolute inset-0 w-full h-full object-cover" />
      {items.map((it) => { const p = getProduct(it.s); return p && <img key={it.s} src={artDataUrl(p.art, p.id)} alt="" className="absolute drop-shadow-md" style={{ left: it.x + '%', top: it.y + '%', width: it.w + '%' }} />; })}
      <div className="absolute left-3 bottom-3 right-3 sm:right-auto bg-white/95 rounded-xl px-3 py-2 text-sm shadow-soft flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-terra" />Living room · bright indirect · budget {inr(8000)}</div>
    </div>
  );
}

export default function Home() {
  useSeo({ title: 'ROOTED · Plants, Seeds and Garden Supplies Online in India', description: 'Find plants that truly suit your space. Upload a photo, see your room designed within your budget, try plants at home and get honest plant care help. Free delivery above ₹999.', path: '/' });
  const all = getAllProducts();
  const best = all.filter((p) => p.bestSeller && p.family !== 'bundle').slice(0, 8);
  const bundles = all.filter((p) => p.family === 'bundle');
  const recentPosts = posts.all().slice(0, 3);
  const blog = articles.all().slice(0, 3);
  const nav = useNavigate();
  const [email, setEmail] = useState(''); const [joined, setJoined] = useState(false);
  const familyArt = useMemo(() => ({ plant: getProduct('monstera-deliciosa'), accessory: getProduct('ceramic-pot-sage-green-8'), seed: getProduct('tomato-hybrid-seeds') }), []);

  return (
    <>
      {/* Hero */}
      <section className="bg-gradient-to-b from-cream to-cream-200/60">
        <div className="container-r grid lg:grid-cols-[1fr_1.1fr] gap-10 items-center py-10 md:py-16">
          <div className="animate-fadeup">
            <p className="eyebrow">AI-assisted plant store for Indian homes</p>
            <h1 className="mt-3 text-[2.6rem] sm:text-5xl lg:text-[3.6rem]">Find plants that truly suit your space.</h1>
            <p className="mt-5 text-lg text-charcoal/80 max-w-xl">Upload a photo of your room. See your space with plants in it, set your budget, buy what you love, and get care help whenever you need it.</p>
            <div className="mt-7 flex flex-wrap gap-3"><Link to="/design-my-space" className="btn-primary text-base px-6"><Icon name="sparkle" />Design My Space</Link><Link to="/shop/plants" className="btn-outline text-base px-6">Shop Plants</Link></div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-charcoal/80">{['Healthy-plant guarantee', 'Try plants at home', 'Free delivery above ₹999'].map((t) => <li key={t} className="flex items-center gap-1.5"><Icon name="check" className="w-4 h-4 text-forest" />{t}</li>)}</ul>
          </div>
          <HeroScene />
        </div>
      </section>

      {/* How it works */}
      <section className="container-r py-14">
        <Reveal><h2 className="text-center">How ROOTED works</h2></Reveal>
        <ol className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[['upload', 'Upload a photo', 'A room, balcony, desk or terrace. Or skip it and answer a few questions.'], ['sparkle', 'See your space designed', 'Plants and pots placed in your photo, within the budget you set.'], ['cart', 'Buy, or try at home', 'Order what you love, or live with a plant for 7 days before you decide.'], ['chat', 'Get help when you ask', 'Chat with the Care Assistant or book a gardener. No nagging reminders.']].map(([i, t, d], n) => (
            <Reveal key={t}><li className="card p-6 h-full"><div className="flex items-center gap-3"><span className="w-11 h-11 rounded-full bg-sage-100 text-forest grid place-items-center"><Icon name={i} /></span><span className="text-sm text-charcoal-500">Step {n + 1}</span></div><h3 className="mt-4 text-2xl">{t}</h3><p className="mt-1 text-charcoal/75">{d}</p></li></Reveal>
          ))}
        </ol>
      </section>

      {/* Shop by space */}
      <section className="bg-white/60 py-14">
        <div className="container-r">
          <div className="flex items-end justify-between gap-4"><h2>Shop by space</h2><Link to="/design-my-space" className="text-forest underline underline-offset-4 hidden sm:inline">Not sure? Design my space</Link></div>
          <div className="mt-8 grid grid-cols-3 sm:grid-cols-3 lg:grid-cols-9 gap-3">
            {SPACES.map((s) => { const p = getAllProducts().find((x) => x.art.type === s.art); return (
              <Link key={s.slug} to={`/shop/plants?space=${s.slug}`} className="group text-center">
                <div className="aspect-square rounded-2xl bg-sage-100 overflow-hidden transition-transform group-hover:-translate-y-1">{photoUrl('space-' + s.slug) ? <img src={smallPhoto(photoUrl('space-' + s.slug))} alt="" loading="lazy" className="w-full h-full object-cover" /> : p && <ProductImage product={p} alt="" className="w-full h-full" />}</div>
                <span className="mt-2 block text-sm font-medium group-hover:text-forest">{s.label}</span>
              </Link>); })}
          </div>
        </div>
      </section>

      {/* Shop by family */}
      <section className="container-r py-14">
        <h2>Shop by family</h2>
        <div className="mt-8 grid md:grid-cols-3 gap-5">
          {(['plant', 'accessory', 'seed'] as const).map((f) => { const p = familyArt[f]; return (
            <Reveal key={f}><Link to={FAMILY_META[f].path} className="group block card overflow-hidden">
              {p && <ProductImage product={p} className="aspect-[4/3]" alt={f === 'plant' ? 'Indoor plants online India' : f === 'seed' ? 'Vegetable seeds India' : 'Plant pots and garden accessories'} />}
              <div className="p-5 flex items-center justify-between"><div><h3 className="text-2xl">{FAMILY_META[f].label}</h3><p className="text-sm text-charcoal/75 mt-1">{FAMILY_META[f].blurb}</p></div><Icon name="arrow" className="w-6 h-6 text-terra shrink-0 transition-transform group-hover:translate-x-1" /></div>
            </Link></Reveal>); })}
        </div>
      </section>

      {/* Trial banner */}
      <section className="container-r">
        <Reveal><div className="rounded-[20px] bg-forest text-cream grid md:grid-cols-[1.3fr_1fr] overflow-hidden">
          <div className="p-8 md:p-12">
            <p className="text-sage text-sm">Plant Trial Program</p>
            <h2 className="text-cream mt-2">Try before you keep.</h2>
            <p className="mt-3 text-cream/85 max-w-lg">Not sure a fiddle leaf fig will like your living room? Pay a small refundable deposit, live with the plant for 7 days, then keep it or we pick it up for free.</p>
            <ul className="mt-5 grid sm:grid-cols-3 gap-3 text-sm">{['Small refundable deposit', '7-day trial window', 'Free pickup if you return'].map((t) => <li key={t} className="bg-white/10 rounded-xl px-3 py-2">{t}</li>)}</ul>
            <div className="mt-6 flex flex-wrap gap-3"><Link to="/shop/plants?mode=trial" className="btn-primary">Browse trial plants</Link><Link to="/trial" className="btn text-cream border border-cream/40 hover:bg-white/10">How it works</Link></div>
          </div>
          <div className="relative min-h-[220px] bg-forest-700">
            {['fiddle-leaf-fig', 'orchid-phalaenopsis', 'calathea-rattlesnake'].map((s, i, arr) => { const p = getProduct(s); const allPhotos = arr.every((x) => getProduct(x)?.images[0]); return p && (allPhotos ? <img key={s} src={smallPhoto(p.images[0])} alt="" loading="lazy" className="absolute top-0 bottom-0 h-full object-cover border-l-4 border-forest-700 first:border-l-0" style={{ left: `${i * 33.33}%`, width: '33.34%' }} /> : <img key={s} src={artDataUrl(p.art, p.id)} alt="" className="absolute bottom-0" style={{ left: `${i * 30 + 2}%`, width: i === 0 ? '44%' : '34%' }} />); })}
          </div>
        </div></Reveal>
      </section>

      {/* Light guide (replaces real/artificial comparison: ROOTED sells natural plants only) */}
      <section className="container-r py-14">
        <h2>What light does your space get?</h2>
        <p className="mt-2 text-charcoal/75 max-w-2xl">Light decides almost everything. Pick yours and we will show plants that will actually grow there.</p>
        <div className="mt-8 grid md:grid-cols-3 gap-5">
          {[['low', 'Low light', 'Bedrooms, hallways, north-facing rooms, office cabins.', 'Snake plant, ZZ plant, peace lily, money plant'], ['bright-indirect', 'Bright, no direct sun', 'Near an east or north window, or a bright room.', 'Monstera, rubber plant, calathea, areca palm'], ['bright-direct', 'Direct sun', 'Sunny balconies, terraces and south or west windows.', 'Hibiscus, jasmine, tulsi, succulents, bougainvillea']].map(([k, t, d, ex]) => (
            <Link key={k} to={`/shop/plants?light=${k}`} className="card p-6 hover:shadow-lift transition-shadow"><Icon name={k === 'low' ? 'leaf' : 'sun'} className={`w-8 h-8 ${k === 'bright-direct' ? 'text-terra' : 'text-forest'}`} /><h3 className="mt-3 text-2xl">{t}</h3><p className="text-charcoal/75 mt-1">{d}</p><p className="mt-3 text-sm"><b>Try:</b> {ex}</p></Link>
          ))}
        </div>
      </section>

      {/* Services strip */}
      <section className="bg-sage-100/70 py-14">
        <div className="container-r grid md:grid-cols-3 gap-5">
          {[['/services/book-a-gardener', 'calendar', 'Book a Gardener', 'Setup, maintenance, pruning, repotting and pest care. Visits from ₹399.'], ['/design-my-space', 'sparkle', 'AI Space Designer', 'See your own room with plants, pots and stands, within your budget.'], ['/care', 'chat', 'Plant Care Chatbot', 'Yellow leaves? Pests? Ask in plain words, or upload a photo.']].map(([to, i, t, d]) => (
            <Link key={to} to={to} className="bg-white rounded-2xl p-6 flex gap-4 hover:shadow-lift transition-shadow"><span className="w-12 h-12 shrink-0 rounded-xl bg-forest text-cream grid place-items-center"><Icon name={i} /></span><span><span className="font-serif text-2xl text-forest block">{t}</span><span className="text-charcoal/75 text-sm">{d}</span></span></Link>
          ))}
        </div>
      </section>

      {/* Bundles carousel */}
      <section className="container-r py-14">
        <div className="flex items-end justify-between gap-4"><h2>Featured bundles</h2><Link to="/shop/bundles" className="text-forest underline underline-offset-4">All kits</Link></div>
        <BundleCarousel ids={bundles.map((b) => b.id)} />
      </section>

      {/* Best sellers */}
      <section className="container-r pb-14">
        <h2>Best sellers</h2>
        <div className="mt-8 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">{best.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      </section>

      {/* Care teaser */}
      <section className="container-r">
        <Reveal><div className="rounded-[20px] bg-white border border-cream-300 grid lg:grid-cols-2 gap-8 p-6 md:p-12 items-center">
          <div>
            <p className="eyebrow">Plant Care Assistant</p>
            <h2 className="mt-2">Help when you ask, not constant notifications.</h2>
            <p className="mt-3 text-charcoal/80">Describe the problem or upload a photo. You get likely causes, a short checklist, the right organic fix, and an honest note when you need an expert.</p>
            <button onClick={() => nav('/care')} className="btn-forest mt-6">Ask a question</button>
          </div>
          <div className="space-y-3" aria-label="Example conversation">
            <div className="ml-auto max-w-[80%] bg-forest text-cream rounded-2xl rounded-br-md px-4 py-3">The bottom leaves of my money plant are turning yellow.</div>
            <div className="max-w-[90%] bg-cream rounded-2xl rounded-bl-md px-4 py-3 border border-cream-300 text-sm">
              <p><b>Most likely:</b> overwatering or poor drainage. <b>Possible:</b> natural ageing of old leaves.</p>
              <p className="mt-2">1. Check the top 3 cm of soil before watering. 2. Empty the saucer after 30 minutes. 3. Remove fully yellow leaves.</p>
            </div>
          </div>
        </div></Reveal>
      </section>

      {/* Community and reviews */}
      <section className="container-r py-14">
        <div className="flex items-end justify-between gap-4"><h2>From the ROOTED Circle</h2><Link to="/community" className="text-forest underline underline-offset-4">Join the community</Link></div>
        <div className="mt-8 grid md:grid-cols-3 gap-5">
          {recentPosts.map((p) => (
            <Link key={p.id} to="/community" className="card overflow-hidden hover:shadow-lift transition-shadow">
              {p.art && <div className="bg-sage-100 aspect-[16/9] grid place-items-center overflow-hidden">{photoForArt(p.art.type) ? <img src={smallPhoto(photoForArt(p.art.type))} alt="" loading="lazy" className="w-full h-full object-cover" /> : <img src={artDataUrl(p.art, p.id)} alt="" className="h-full" />}</div>}
              <div className="p-5"><p className="text-xs text-charcoal-500">{p.category} · {p.author}</p><h3 className="mt-1 text-xl leading-snug">{p.title}</h3><p className="text-sm text-charcoal/75 mt-1 line-clamp-2">{p.body}</p><p className="mt-2 text-sm text-terra flex items-center gap-1"><Icon name="heart" className="w-4 h-4" />{p.likes}</p></div>
            </Link>
          ))}
        </div>
        <div className="mt-8 grid md:grid-cols-3 gap-5">
          {[['Ananya S.', 'Arrived healthy and well packed. Not a single broken leaf.', 5], ['Karthik V.', 'The care assistant told me I was overwatering. My plant recovered in two weeks.', 5], ['Meera K.', 'Tried a fiddle leaf fig at home first, then kept it. Loved that option.', 5]].map(([n, t, r]) => (
            <figure key={n as string} className="bg-cream-200/70 rounded-2xl p-5"><Stars value={r as number} label={false} /><blockquote className="mt-2 font-serif text-xl text-forest leading-snug">“{t}”</blockquote><figcaption className="mt-2 text-sm text-charcoal-500">{n} · sample review</figcaption></figure>
          ))}
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-y border-cream-300 bg-white/60">
        <ul className="container-r py-6 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          {[['leaf', 'Curated catalogue'], ['shield', 'Healthy-plant guarantee'], ['box', 'Protective packaging'], ['chat', 'Honest care advice']].map(([i, t]) => <li key={t} className="flex items-center gap-2 justify-center"><Icon name={i} className="w-5 h-5 text-forest" />{t}</li>)}
        </ul>
      </section>

      {/* Blog */}
      <section className="container-r py-14">
        <div className="flex items-end justify-between gap-4"><h2>Learn with ROOTED</h2><Link to="/blog" className="text-forest underline underline-offset-4">All articles</Link></div>
        <div className="mt-8 grid md:grid-cols-3 gap-5">
          {blog.map((a) => (
            <Link key={a.slug} to={`/blog/${a.slug}`} className="card overflow-hidden group">
              <div className="aspect-[16/9] bg-cream-200 grid place-items-center overflow-hidden">{photoForArt(a.art?.type) ? <img src={smallPhoto(photoForArt(a.art?.type))} alt="" loading="lazy" className="w-full h-full object-cover transition-transform group-hover:scale-105" /> : <img src={artDataUrl(a.art, a.slug)} alt="" className="h-full transition-transform group-hover:scale-105" />}</div>
              <div className="p-5"><p className="text-xs text-charcoal-500">{a.category} · {a.readMins} min read</p><h3 className="mt-1 text-xl leading-snug group-hover:underline">{a.title}</h3></div>
            </Link>
          ))}
        </div>
      </section>

      {/* Newsletter */}
      <section className="container-r">
        <div className="rounded-[20px] bg-sage-100 p-8 md:p-12 text-center">
          <h2>One calm email a month</h2>
          <p className="mt-2 text-charcoal/80">Seasonal planting tips for India, new plants and member offers. No spam, unsubscribe any time.</p>
          {joined ? <p className="mt-5 text-forest font-medium" role="status">Thank you for joining. See you next month.</p> : (
            <form className="mt-5 flex flex-col sm:flex-row gap-2 max-w-md mx-auto" onSubmit={(e) => { e.preventDefault(); if (/^\S+@\S+\.\S+$/.test(email)) setJoined(true); }}>
              <label htmlFor="home-nl" className="sr-only">Email address</label>
              <input id="home-nl" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" className="input" /><button className="btn-primary">Subscribe</button>
            </form>)}
        </div>
      </section>
    </>
  );
}

function BundleCarousel({ ids }: { ids: string[] }) {
  const id = 'bundle-carousel';
  const scroll = (d: number) => { const el = document.getElementById(id); el?.scrollBy({ left: d * (el.clientWidth * 0.8), behavior: 'smooth' }); };
  return (
    <div className="relative mt-8">
      <div id={id} className="scroll-x" tabIndex={0} aria-label="Bundles" onKeyDown={(e) => { if (e.key === 'ArrowRight') scroll(1); if (e.key === 'ArrowLeft') scroll(-1); }}>
        {ids.map((bid) => { const p = getProduct(bid)!; const save = (p.bundle?.compareAt ?? 0) - p.price; return (
          <Link key={bid} to={productPath(p)} className="w-[260px] sm:w-[300px] card overflow-hidden group">
            <ProductImage product={p} className="aspect-[4/3]" />
            <div className="p-4"><h3 className="text-xl">{p.name}</h3><p className="text-sm text-charcoal/75 line-clamp-2 mt-1">{p.bundle?.audience}</p><p className="mt-2"><span className="font-semibold">{inr(p.price)}</span>{save > 0 && <span className="ml-2 badge bg-terra-50 text-terra-600">Save {inr(save)}</span>}</p></div>
          </Link>); })}
      </div>
      <div className="hidden md:flex gap-2 justify-end mt-3"><button className="btn-outline btn-sm" onClick={() => scroll(-1)} aria-label="Previous bundles"><Icon name="left" /></button><button className="btn-outline btn-sm" onClick={() => scroll(1)} aria-label="Next bundles"><Icon name="chevron" /></button></div>
    </div>
  );
}
