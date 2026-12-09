import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import type { Family, Product } from '../types';
import { getAllProducts, effectivePrice, familyFromPath, isTrialEligible, searchProducts, getExtraCategories, articles } from '../services/productService';
import { CATEGORIES, FAMILY_META, SPACES, catLabel, spaceLabel } from '../data/catalog';
import { useSeo, breadcrumbLd } from '../hooks/useSeo';
import { ProductCard, SkeletonGrid, Breadcrumbs, Empty, PageHeader } from '../components/ui';
import Icon from '../components/Icon';
import NotFound from './NotFound';

const PAGE = 24;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const sizeOf = (p: Product) => (['fiddle', 'banana', 'papaya', 'palm', 'monstera', 'rubber', 'tree', 'topiary'].includes(p.art.type as string) ? 'Statement' : ['succulent', 'cactus', 'herb', 'pearls', 'aloe', 'jade'].includes(p.art.type as string) ? 'Compact' : 'Medium');
function seasonHas(season: string, m: string) {
  if (/all year/i.test(season)) return true;
  return season.split(/,|and/).some((rng) => { const [a, b] = rng.trim().split(/[–-]/).map((x) => MONTHS.indexOf(x.trim().slice(0, 3))); if (a < 0) return false; const t = MONTHS.indexOf(m); const end = b >= 0 ? b : a; return a <= end ? t >= a && t <= end : t >= a || t <= end; });
}

export default function Shop({ gifts = false, search = false }: { gifts?: boolean; search?: boolean }) {
  const { family: famSeg, category } = useParams();
  const [sp, setSp] = useSearchParams();
  const family: Family | undefined = famSeg ? familyFromPath(famSeg) : undefined;
  const q = sp.get('q') ?? '';
  const [loading, setLoading] = useState(true);
  const [shown, setShown] = useState(PAGE);
  const [drawer, setDrawer] = useState(false);
  const setParam = (k: string, v: string | null) => { const n = new URLSearchParams(sp); if (v == null || v === '') n.delete(k); else n.set(k, v); setSp(n, { replace: true }); };
  const toggleMulti = (k: string, v: string) => { const cur = (sp.get(k) ?? '').split(',').filter(Boolean); setParam(k, (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]).join(',')); };
  const multi = (k: string) => (sp.get(k) ?? '').split(',').filter(Boolean);
  useEffect(() => { setLoading(true); setShown(PAGE); const t = setTimeout(() => setLoading(false), 220); return () => clearTimeout(t); }, [famSeg, category, sp.toString()]);

  const cat = CATEGORIES.find((c) => c.slug === category && c.family === family) ?? getExtraCategories().find((c) => c.slug === category && c.family === family);
  const invalid = (famSeg && !family) || (category && !cat);

  const base = useMemo(() => {
    let l = getAllProducts();
    if (search) l = searchProducts(q, l);
    else if (gifts) l = l.filter((p) => p.giftable);
    else if (family) l = l.filter((p) => p.family === family && (!category || p.category === category || p.subcategories.includes(category)));
    else l = l.filter((p) => p.family !== 'bundle');
    return l;
  }, [family, category, gifts, search, q, getAllProducts().length]);

  const list = useMemo(() => {
    let l = [...base];
    const mode = sp.get('mode'); if (mode === 'trial') l = l.filter(isTrialEligible); if (mode === 'sale') l = l.filter((p) => p.family === 'plant');
    const light = multi('light'); if (light.length) l = l.filter((p) => p.plant && light.includes(p.plant.light));
    const maint = multi('care'); if (maint.length) l = l.filter((p) => p.plant && maint.includes(String(p.plant.maintenance)));
    if (sp.get('pet') === '1') l = l.filter((p) => p.plant?.petSafe);
    const space = sp.get('space'); if (space) l = l.filter((p) => p.plant?.spaces.includes(space));
    const size = multi('size'); if (size.length) l = l.filter((p) => p.family === 'plant' && size.includes(sizeOf(p)));
    const min = Number(sp.get('min') || 0), max = Number(sp.get('max') || 0); if (min) l = l.filter((p) => effectivePrice(p) >= min); if (max) l = l.filter((p) => effectivePrice(p) <= max);
    const rating = Number(sp.get('rating') || 0); if (rating) l = l.filter((p) => p.rating >= rating);
    const brand = multi('brand'); if (brand.length) l = l.filter((p) => p.brand && brand.includes(p.brand));
    const mat = multi('material'); if (mat.length) l = l.filter((p) => p.accessory && mat.includes(p.accessory.material));
    const nat = multi('nature'); if (nat.length) l = l.filter((p) => p.accessory && nat.includes(p.accessory.nature));
    const season = sp.get('season'); if (season) l = l.filter((p) => p.seed && seasonHas(p.seed.sowingSeason, season));
    const diff = multi('difficulty'); if (diff.length) l = l.filter((p) => p.seed && diff.includes(p.seed.difficulty));
    const sub = sp.get('sub'); if (sub) l = l.filter((p) => p.category === sub || p.subcategories.includes(sub));
    const sort = sp.get('sort') ?? 'recommended';
    if (sort === 'price-asc') l.sort((a, b) => effectivePrice(a) - effectivePrice(b));
    if (sort === 'price-desc') l.sort((a, b) => effectivePrice(b) - effectivePrice(a));
    if (sort === 'newest') l.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    if (sort === 'rating') l.sort((a, b) => b.rating - a.rating);
    if (sort === 'recommended' && !search) l.sort((a, b) => Number(b.bestSeller) - Number(a.bestSeller) || b.rating * Math.log(b.reviewCount + 2) - a.rating * Math.log(a.reviewCount + 2));
    return l;
  }, [base, sp.toString()]);

  const title = search ? `Search results for “${q}”` : gifts ? 'Plant gifts' : cat ? `${cat.label}${family === 'seed' ? ' seeds' : family === 'plant' ? ' plants' : ''}` : family ? FAMILY_META[family as 'plant'].label : 'Shop all';
  const desc = search ? `Plants, accessories and seeds matching “${q}”.` : gifts ? 'Thoughtful plant gifts for housewarmings, birthdays and thank-yous, delivered across India.' : cat && 'description' in cat ? (cat as unknown as { description: string }).description : family ? FAMILY_META[family as 'plant'].blurb : 'Browse every plant, pot, soil, tool and seed packet at ROOTED.';
  const path = search ? '/search' : gifts ? '/shop/gifts' : `/shop${famSeg ? '/' + famSeg : ''}${category ? '/' + category : ''}`;
  const crumbs = [{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop' }, ...(family ? [{ name: FAMILY_META[family as 'plant']?.label ?? 'Bundles', path: `/shop/${famSeg}` }] : []), ...(cat ? [{ name: cat.label, path }] : []), ...(gifts ? [{ name: 'Gifts', path }] : []), ...(search ? [{ name: 'Search', path }] : [])];
  useSeo({ title: `${title}${family === 'plant' && !cat ? ' Online in India' : ''}`, description: desc, path, noindex: search, jsonLd: breadcrumbLd(crumbs) });
  if (invalid) return <NotFound />;

  const brands = [...new Set(base.map((p) => p.brand).filter(Boolean))] as string[];
  const materials = [...new Set(base.map((p) => p.accessory?.material).filter(Boolean))] as string[];
  const hasPlants = base.some((p) => p.family === 'plant'), hasAcc = base.some((p) => p.family === 'accessory'), hasSeeds = base.some((p) => p.family === 'seed');
  const activeCount = [...sp.keys()].filter((k) => !['sort', 'q'].includes(k)).length;
  const subcats = family ? CATEGORIES.filter((c) => c.family === family) : [];
  const relatedArticles = search ? articles.all().filter((a) => (a.title + a.excerpt).toLowerCase().includes(q.toLowerCase())) : [];

  const Chip = ({ k, v, label, multiSel = true }: { k: string; v: string; label: string; multiSel?: boolean }) => {
    const on = multiSel ? multi(k).includes(v) : sp.get(k) === v;
    return <button onClick={() => (multiSel ? toggleMulti(k, v) : setParam(k, on ? null : v))} className={on ? 'chip-on' : 'chip-off'} aria-pressed={on}>{label}</button>;
  };
  const Group = ({ title, children }: { title: string; children: React.ReactNode }) => <fieldset className="py-4 border-b border-cream-300"><legend className="text-sm font-semibold mb-2">{title}</legend><div className="flex flex-wrap gap-1.5">{children}</div></fieldset>;
  const filters = (
    <div>
      {hasPlants && <>
        <Group title="Buy or try"><Chip k="mode" v="sale" label="For sale" multiSel={false} /><Chip k="mode" v="trial" label="Try at home" multiSel={false} /></Group>
        <Group title="Light need"><Chip k="light" v="low" label="Low light" /><Chip k="light" v="bright-indirect" label="Bright indirect" /><Chip k="light" v="bright-direct" label="Direct sun" /></Group>
        <Group title="Maintenance"><Chip k="care" v="1" label="Easy" /><Chip k="care" v="2" label="Moderate" /><Chip k="care" v="3" label="Needs attention" /></Group>
        <Group title="Pets"><Chip k="pet" v="1" label="Pet-safe only" multiSel={false} /></Group>
        <Group title="Plant size"><Chip k="size" v="Compact" label="Compact" /><Chip k="size" v="Medium" label="Medium" /><Chip k="size" v="Statement" label="Statement" /></Group>
        <Group title="Space type">{SPACES.map((s) => <Chip key={s.slug} k="space" v={s.slug} label={s.label} multiSel={false} />)}</Group>
      </>}
      {hasAcc && <>
        <Group title="Organic or chemical"><Chip k="nature" v="organic" label="Organic" /><Chip k="nature" v="chemical" label="Chemical (handle with care)" /><Chip k="nature" v="neutral" label="Not applicable" /></Group>
        {materials.length > 1 && <Group title="Material">{materials.slice(0, 14).map((m) => <Chip key={m} k="material" v={m} label={m} />)}</Group>}
      </>}
      {hasSeeds && <>
        <Group title="Sow in (season)">{MONTHS.map((m) => <Chip key={m} k="season" v={m} label={m} multiSel={false} />)}</Group>
        <Group title="Difficulty"><Chip k="difficulty" v="Easy" label="Easy" /><Chip k="difficulty" v="Moderate" label="Moderate" /><Chip k="difficulty" v="Hard" label="Hard" /></Group>
      </>}
      {brands.length > 1 && <Group title="Brand">{brands.map((b) => <Chip key={b} k="brand" v={b} label={b} />)}</Group>}
      <fieldset className="py-4 border-b border-cream-300"><legend className="text-sm font-semibold mb-2">Price (₹)</legend>
        <div className="flex items-center gap-2"><label className="sr-only" htmlFor="pmin">Minimum price</label><input id="pmin" inputMode="numeric" className="input" placeholder="Min" defaultValue={sp.get('min') ?? ''} onBlur={(e) => setParam('min', e.target.value.replace(/\D/g, ''))} /><span>–</span><label className="sr-only" htmlFor="pmax">Maximum price</label><input id="pmax" inputMode="numeric" className="input" placeholder="Max" defaultValue={sp.get('max') ?? ''} onBlur={(e) => setParam('max', e.target.value.replace(/\D/g, ''))} /></div>
        <div className="flex flex-wrap gap-1.5 mt-2">{[[0, 300], [300, 700], [700, 1500], [1500, 0]].map(([a, b]) => <button key={a + '-' + b} className="chip-off text-xs" onClick={() => { const n = new URLSearchParams(sp); a ? n.set('min', String(a)) : n.delete('min'); b ? n.set('max', String(b)) : n.delete('max'); setSp(n, { replace: true }); }}>{b ? `₹${a}–₹${b}` : `₹${a}+`}</button>)}</div>
      </fieldset>
      <Group title="Rating"><Chip k="rating" v="4.5" label="4.5★ and up" multiSel={false} /><Chip k="rating" v="4" label="4★ and up" multiSel={false} /></Group>
      {activeCount > 0 && <button className="mt-4 text-sm underline text-terra-600" onClick={() => setSp(new URLSearchParams(q ? { q } : {}), { replace: true })}>Clear all filters</button>}
    </div>
  );

  return (
    <div className="container-r">
      <Breadcrumbs items={crumbs} />
      <PageHeader title={title} intro={desc}>
        {sp.get('space') && <p className="mt-3"><span className="chip-on">Space: {spaceLabel(sp.get('space')!)} <button onClick={() => setParam('space', null)} aria-label="Remove space filter"><Icon name="close" className="w-4 h-4" /></button></span></p>}
      </PageHeader>
      {subcats.length > 0 && (
        <nav aria-label="Categories" className="flex gap-2 overflow-x-auto pb-4 -mx-1 px-1">
          <Link to={`/shop/${famSeg}`} className={!category ? 'chip-on' : 'chip-off'}>All</Link>
          {subcats.map((c) => <Link key={c.slug} to={`/shop/${famSeg}/${c.slug}`} className={category === c.slug ? 'chip-on' : 'chip-off'}>{c.label}</Link>)}
        </nav>
      )}
      {!family && !search && !gifts && (
        <div className="grid sm:grid-cols-3 gap-3 mb-6">{(['plant', 'accessory', 'seed'] as const).map((f) => <Link key={f} to={FAMILY_META[f].path} className="card p-4 flex items-center justify-between hover:shadow-lift"><span><span className="font-serif text-2xl text-forest block">{FAMILY_META[f].label}</span><span className="text-sm text-charcoal-500">{FAMILY_META[f].blurb}</span></span><Icon name="arrow" className="text-terra shrink-0" /></Link>)}</div>
      )}
      <div className="grid lg:grid-cols-[260px_1fr] gap-8">
        <aside className="hidden lg:block" aria-label="Filters"><h2 className="text-2xl">Filters</h2>{filters}</aside>
        <section aria-label="Products">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <p className="text-sm text-charcoal-500" aria-live="polite">{loading ? 'Loading…' : `${list.length} product${list.length === 1 ? '' : 's'}`}</p>
            <div className="flex items-center gap-2">
              <button className="lg:hidden btn-outline btn-sm" onClick={() => setDrawer(true)}><Icon name="filter" className="w-4 h-4" />Filters{activeCount ? ` (${activeCount})` : ''}</button>
              <label htmlFor="sort" className="sr-only">Sort by</label>
              <select id="sort" className="input min-h-[40px] py-1 w-auto" value={sp.get('sort') ?? 'recommended'} onChange={(e) => setParam('sort', e.target.value === 'recommended' ? null : e.target.value)}>
                <option value="recommended">Recommended</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="newest">Newest</option><option value="rating">Best rated</option>
              </select>
            </div>
          </div>
          {loading ? <SkeletonGrid n={8} /> : list.length === 0 ? (
            <Empty icon="search" title="No products match" text={search ? `We could not find anything for “${q}”. Try a simpler word, like “snake plant” or “pots”.` : 'Try removing a filter or two.'} action={<div className="flex gap-2 justify-center"><button className="btn-outline" onClick={() => setSp(new URLSearchParams(), { replace: true })}>Clear filters</button><Link to="/design-my-space" className="btn-primary">Let AI suggest plants</Link></div>} />
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">{list.slice(0, shown).map((p) => <ProductCard key={p.id} p={p} />)}</div>
              {shown < list.length && <div className="text-center mt-8"><button className="btn-outline" onClick={() => setShown((s) => s + PAGE)}>Load more ({list.length - shown} more)</button></div>}
            </>
          )}
          {relatedArticles.length > 0 && <div className="mt-10"><h2 className="text-2xl">Articles</h2><ul className="mt-3 space-y-2">{relatedArticles.map((a) => <li key={a.slug}><Link className="underline text-forest" to={`/blog/${a.slug}`}>{a.title}</Link></li>)}</ul></div>}
          {cat && family === 'plant' && <p className="mt-10 text-sm text-charcoal-500">Looking for something else? See <Link className="underline" to="/shop/accessories/pots-planters">pots and planters</Link>, <Link className="underline" to="/shop/accessories/soil-mixes">potting mixes</Link> or read <Link className="underline" to="/blog/low-light-indoor-plants-india">our guide to low light indoor plants</Link>.</p>}
        </section>
      </div>
      {drawer && (
        <div className="fixed inset-0 z-[60] lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-charcoal/50" onClick={() => setDrawer(false)} />
          <div className="absolute right-0 top-0 bottom-0 w-[90%] max-w-sm bg-cream overflow-y-auto p-5">
            <div className="flex items-center justify-between"><h2 className="text-2xl">Filters</h2><button className="w-11 h-11 grid place-items-center" onClick={() => setDrawer(false)} aria-label="Close filters"><Icon name="close" /></button></div>
            {filters}
            <button className="btn-forest w-full mt-6 sticky bottom-0" onClick={() => setDrawer(false)}>Show {list.length} products</button>
          </div>
        </div>
      )}
    </div>
  );
}
export { catLabel };
