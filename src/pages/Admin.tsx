import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Article, Coupon, Family, OrderStatus, Product, TrialStatus, BookingStatus, Variant } from '../types';
import { useStore } from '../context/Store';
import { useSeo } from '../hooks/useSeo';
import { getAllProducts, getProduct, createProduct, saveProduct, deleteProducts, duplicateProduct, bulkUpdate, addCategory, getExtraCategories, effectivePrice, orders, trials, bookings, reviews, coupons, articles, users, productsToCsv, CSV_TEMPLATE, validateCsv, productPath, slugify, type ImportRow } from '../services/productService';
import { CATEGORIES, catLabel } from '../data/catalog';
import { GARDENERS } from '../data/content';
import { BLOG_CATEGORIES } from '../data/articles';
import { read, usageBytes, QuotaError } from '../services/storage';
import { track } from '../services/analytics';
import { Logo, ProductCard, ProductImage, inr, Modal, fileToDataUrl, saveFile, Empty } from '../components/ui';
import Icon from '../components/Icon';

const NAV = [['', 'Dashboard', 'home'], ['products', 'Products', 'shop'], ['add', 'Add product', 'plus'], ['import', 'Bulk import', 'upload'], ['orders', 'Orders', 'box'], ['trials', 'Trial requests', 'leaf'], ['bookings', 'Gardener bookings', 'calendar'], ['customers', 'Customers', 'user'], ['reviews', 'Reviews', 'star'], ['coupons', 'Coupons', 'sparkle'], ['blog', 'Blog posts', 'edit'], ['guide', 'How to add products', 'info']] as const;

export default function Admin() {
  const { user } = useStore(); const { section = '' } = useParams();
  useSeo({ title: 'Admin', description: 'ROOTED store admin', noindex: true });
  if (!user?.isAdmin) return <AdminLogin />;
  const editId = section.startsWith('edit-') ? section.slice(5) : null;
  return (
    <div className="min-h-screen bg-cream-200/50 lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="bg-forest text-cream lg:min-h-screen p-4 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
        <div className="flex items-center justify-between"><Link to="/admin"><Logo light className="h-11" /></Link><Link to="/" className="text-xs underline lg:hidden">View store</Link></div>
        <p className="text-xs text-sage mt-1">Store admin</p>
        <nav aria-label="Admin" className="mt-5 flex lg:flex-col gap-1 overflow-x-auto">{NAV.map(([k, l, i]) => <Link key={k} to={`/admin${k ? '/' + k : ''}`} aria-current={section === k ? 'page' : undefined} className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm whitespace-nowrap ${section === k ? 'bg-white/15' : 'hover:bg-white/10'}`}><Icon name={i} className="w-4 h-4" />{l}</Link>)}</nav>
        <Link to="/" className="hidden lg:flex mt-6 text-sm underline items-center gap-1"><Icon name="arrow" className="w-4 h-4 rotate-180" />View store</Link>
      </aside>
      <main className="p-4 md:p-8 min-w-0">
        {editId ? <ProductForm id={editId} /> : ({ '': <Dash />, products: <Products />, add: <ProductForm />, import: <Import />, orders: <Orders />, trials: <Trials />, bookings: <Bookings />, customers: <Customers />, reviews: <Reviews />, coupons: <Coupons />, blog: <Blog />, guide: <Guide /> } as Record<string, JSX.Element>)[section] ?? <Dash />}
      </main>
    </div>
  );
}

function AdminLogin() {
  const { login, user } = useStore(); const [e, setE] = useState('admin@rooted.in'); const [p, setP] = useState(''); const [err, setErr] = useState('');
  return (
    <div className="min-h-[70vh] grid place-items-center p-4"><form className="card p-6 w-full max-w-sm space-y-4" onSubmit={(ev) => { ev.preventDefault(); if (e.trim().toLowerCase() !== 'admin@rooted.in') return setErr('This account is not an admin.'); const r = login(e, p); if (r) setErr(r); }}>
      <Logo className="h-12" /><h1 className="text-3xl">Admin sign in</h1>{user && <p className="text-sm text-terra-600">You are signed in as a customer. Sign in with the admin account to continue.</p>}
      <div><label className="label" htmlFor="ae">Email</label><input id="ae" className="input" value={e} onChange={(x) => setE(x.target.value)} /></div>
      <div><label className="label" htmlFor="ap">Password</label><input id="ap" type="password" className="input" value={p} onChange={(x) => setP(x.target.value)} /></div>
      {err && <p className="text-sm text-terra-600" role="alert">{err}</p>}
      <button className="btn-forest w-full">Sign in</button><p className="text-xs text-charcoal-500">Demo: admin@rooted.in / rooted123</p><Link to="/" className="text-sm underline block">Back to store</Link>
    </form></div>
  );
}

const H = ({ children, sub, actions }: { children: React.ReactNode; sub?: string; actions?: React.ReactNode }) => <div className="flex flex-wrap items-end justify-between gap-3 mb-6"><div><h1 className="text-4xl">{children}</h1>{sub && <p className="text-charcoal/70 mt-1">{sub}</p>}</div>{actions}</div>;
const Badge = ({ s }: { s: string }) => <span className={`badge ${/Deliver|Kept|Completed|approved|published|Returned/.test(s) ? 'bg-sage-100 text-forest' : /Cancel|reject|draft/.test(s) ? 'bg-cream-300 text-charcoal' : 'bg-terra-50 text-terra-600'}`}>{s}</span>;

function Dash() {
  const all = getAllProducts({ includeDrafts: true }); const low = all.filter((p) => p.stock < 8 && p.status === 'published');
  const os = orders.all(); const revenue = os.reduce((t, o) => t + o.total, 0);
  const months = [['Jul', 182000], ['Aug', 214000], ['Sep', 236500], ['Oct', 301200], ['Nov', 348900], ['Dec', 162400 + revenue]] as const;
  const max = Math.max(...months.map((m) => m[1]));
  const fam = (['plant', 'accessory', 'seed', 'bundle'] as Family[]).map((f) => [f, [41, 27, 12, 20][['plant', 'accessory', 'seed', 'bundle'].indexOf(f)]] as const);
  const events = read<{ event: string; at: string }[]>('analytics', []).slice(0, 8);
  const kpis = [['Orders (this browser)', os.length], ['Revenue (this browser)', inr(revenue)], ['Active trials', trials.all().filter((t) => ['Requested', 'Delivered', 'Return requested'].includes(t.status)).length], ['Upcoming visits', bookings.all().filter((b) => b.status === 'Confirmed' || b.status === 'Assigned').length], ['Published products', all.filter((p) => p.status === 'published').length], ['Reviews to moderate', reviews.all().filter((r) => r.status === 'pending').length]];
  return (
    <div>
      <H sub="Sample figures plus anything created in this browser.">Dashboard</H>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">{kpis.map(([l, v]) => <div key={l} className="card p-5"><p className="text-sm text-charcoal-500">{l}</p><p className="text-3xl font-serif text-forest mt-1">{v}</p></div>)}</div>
      <div className="grid lg:grid-cols-2 gap-5 mt-6">
        <section className="card p-5"><h2 className="text-2xl">Monthly sales (₹, sample)</h2><ul className="mt-4 space-y-2">{months.map(([m, v]) => <li key={m} className="grid grid-cols-[40px_1fr_90px] items-center gap-2 text-sm"><span>{m}</span><div className="h-5 bg-cream-200 rounded"><div className="h-full rounded bg-forest" style={{ width: `${(v / max) * 100}%` }} /></div><span className="text-right tabular-nums">{inr(v)}</span></li>)}</ul></section>
        <section className="card p-5"><h2 className="text-2xl">Sales mix by family (%, sample)</h2><ul className="mt-4 space-y-2">{fam.map(([f, v]) => <li key={f} className="grid grid-cols-[90px_1fr_40px] items-center gap-2 text-sm"><span className="capitalize">{({ plant: 'Plants', accessory: 'Accessories', seed: 'Seeds', bundle: 'Bundles' } as Record<string, string>)[f] ?? f}</span><div className="h-5 bg-cream-200 rounded"><div className="h-full rounded bg-sage-600" style={{ width: `${v * 2}%` }} /></div><span className="text-right">{v}%</span></li>)}</ul></section>
        <section className="card p-5"><h2 className="text-2xl flex items-center gap-2"><Icon name="alert" className="text-terra" />Low-stock alerts ({low.length})</h2>{low.length ? <ul className="mt-3 divide-y divide-cream-300 max-h-72 overflow-y-auto">{low.map((p) => <li key={p.id} className="py-2 flex items-center justify-between gap-2 text-sm"><span>{p.name}</span><span className="flex items-center gap-2"><b className="text-terra-600">{p.stock} left</b><Link to={`/admin/edit-${p.id}`} className="underline">Restock</Link></span></li>)}</ul> : <p className="mt-2 text-sm">All good.</p>}</section>
        <section className="card p-5"><h2 className="text-2xl">Recent analytics events</h2>{events.length ? <ul className="mt-3 text-sm space-y-1">{events.map((e, i) => <li key={i} className="flex justify-between"><code>{e.event}</code><span className="text-charcoal-500">{new Date(e.at).toLocaleTimeString('en-IN')}</span></li>)}</ul> : <p className="mt-2 text-sm text-charcoal-500">Use the store and events (add_to_cart, design_generated…) will appear here.</p>}</section>
      </div>
    </div>
  );
}

function Products() {
  const nav = useNavigate(); const { toast } = useStore();
  const [q, setQ] = useState(''); const [fam, setFam] = useState(''); const [cat, setCat] = useState(''); const [stock, setStock] = useState(''); const [status, setStatus] = useState(''); const [sort, setSort] = useState('newest');
  const [sel, setSel] = useState<string[]>([]); const [bulk, setBulk] = useState<'' | 'category' | 'price'>(''); const [bulkVal, setBulkVal] = useState(''); const [confirmDel, setConfirmDel] = useState<string[] | null>(null); const [page, setPage] = useState(0);
  const all = getAllProducts({ includeDrafts: true });
  const list = useMemo(() => {
    let l = all.filter((p) => (!q || (p.name + p.sku + p.tags.join(' ')).toLowerCase().includes(q.toLowerCase())) && (!fam || p.family === fam) && (!cat || p.category === cat) && (!status || p.status === status) && (!stock || (stock === 'low' ? p.stock > 0 && p.stock < 8 : stock === 'out' ? p.stock === 0 : p.stock >= 8)));
    const s = { newest: (a: Product, b: Product) => b.createdAt.localeCompare(a.createdAt), name: (a: Product, b: Product) => a.name.localeCompare(b.name), price: (a: Product, b: Product) => effectivePrice(a) - effectivePrice(b), stock: (a: Product, b: Product) => a.stock - b.stock }[sort]!;
    return [...l].sort(s);
  }, [all, q, fam, cat, stock, status, sort]);
  const PER = 25; const pageList = list.slice(page * PER, page * PER + PER);
  const allSel = pageList.length > 0 && pageList.every((p) => sel.includes(p.id));
  const cats = CATEGORIES.filter((c) => !fam || c.family === fam);
  return (
    <div>
      <H sub={`${all.length} products in the catalogue`} actions={<div className="flex flex-wrap gap-2"><button className="btn-outline btn-sm" onClick={() => saveFile('rooted-products.csv', productsToCsv(all))}><Icon name="download" className="w-4 h-4" />Export CSV</button><button className="btn-outline btn-sm" onClick={() => saveFile('rooted-products.json', JSON.stringify(all, null, 2))}><Icon name="download" className="w-4 h-4" />Export JSON</button><Link to="/admin/add" className="btn-primary btn-sm"><Icon name="plus" className="w-4 h-4" />Add product</Link></div>}>Products</H>
      <div className="card p-4 grid sm:grid-cols-3 lg:grid-cols-6 gap-2">
        <label className="sr-only" htmlFor="aq">Search</label><input id="aq" className="input lg:col-span-2" placeholder="Search name, SKU, tag" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} />
        <select className="input" aria-label="Family" value={fam} onChange={(e) => { setFam(e.target.value); setCat(''); setPage(0); }}><option value="">All families</option><option value="plant">Plants</option><option value="accessory">Accessories</option><option value="seed">Seeds</option><option value="bundle">Bundles</option></select>
        <select className="input" aria-label="Category" value={cat} onChange={(e) => { setCat(e.target.value); setPage(0); }}><option value="">All categories</option>{cats.map((c) => <option key={c.family + c.slug} value={c.slug}>{c.label}</option>)}</select>
        <select className="input" aria-label="Stock" value={stock} onChange={(e) => setStock(e.target.value)}><option value="">Any stock</option><option value="in">In stock</option><option value="low">Low stock</option><option value="out">Out of stock</option></select>
        <select className="input" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Any status</option><option value="published">Published</option><option value="draft">Draft</option></select>
      </div>
      {sel.length > 0 && (
        <div className="mt-3 card p-3 flex flex-wrap items-center gap-2 bg-forest-50" role="region" aria-label="Bulk actions">
          <span className="text-sm font-medium">{sel.length} selected</span>
          <button className="btn-outline btn-sm" onClick={() => { bulkUpdate(sel, (p) => ({ ...p, status: 'published' })); toast('Published'); }}>Publish</button>
          <button className="btn-outline btn-sm" onClick={() => { bulkUpdate(sel, (p) => ({ ...p, status: 'draft' })); toast('Unpublished'); }}>Unpublish</button>
          <button className="btn-outline btn-sm" onClick={() => setBulk('category')}>Change category</button>
          <button className="btn-outline btn-sm" onClick={() => setBulk('price')}>Adjust price</button>
          <button className="btn-ghost btn-sm text-terra-600" onClick={() => setConfirmDel(sel)}>Delete</button>
          <button className="btn-ghost btn-sm" onClick={() => setSel([])}>Clear</button>
        </div>
      )}
      <div className="mt-3 card overflow-x-auto">
        <table className="w-full text-sm min-w-[820px]">
          <thead className="bg-cream-200/70 text-left"><tr><th className="p-3 w-10"><input type="checkbox" aria-label="Select all on this page" checked={allSel} onChange={() => setSel(allSel ? sel.filter((id) => !pageList.some((p) => p.id === id)) : [...new Set([...sel, ...pageList.map((p) => p.id)])])} /></th><th className="p-3">Product</th><th className="p-3">Family / category</th><th className="p-3"><button onClick={() => setSort('price')} className="underline-offset-2 hover:underline">Price</button></th><th className="p-3"><button onClick={() => setSort('stock')} className="hover:underline">Stock</button></th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-cream-300">{pageList.map((p) => (
            <tr key={p.id} className="hover:bg-cream/60">
              <td className="p-3"><input type="checkbox" aria-label={`Select ${p.name}`} checked={sel.includes(p.id)} onChange={() => setSel(sel.includes(p.id) ? sel.filter((x) => x !== p.id) : [...sel, p.id])} /></td>
              <td className="p-3"><div className="flex items-center gap-3"><ProductImage product={p} className="w-10 h-10 rounded-lg overflow-hidden shrink-0" /><div><p className="font-medium">{p.name}</p><p className="text-xs text-charcoal-500">{p.sku}</p></div></div></td>
              <td className="p-3 capitalize">{p.family}<span className="block text-xs text-charcoal-500 normal-case">{catLabel(p.category, p.family)}</span></td>
              <td className="p-3 whitespace-nowrap">{inr(effectivePrice(p))}{p.salePrice && <span className="block text-xs line-through text-charcoal-500">{inr(p.price)}</span>}</td>
              <td className={`p-3 ${p.stock < 8 ? 'text-terra-600 font-medium' : ''}`}>{p.stock}</td>
              <td className="p-3"><Badge s={p.status} /></td>
              <td className="p-3"><div className="flex justify-end gap-1"><button className="btn-ghost btn-sm" onClick={() => nav(`/admin/edit-${p.id}`)} aria-label={`Edit ${p.name}`}><Icon name="edit" className="w-4 h-4" /></button><button className="btn-ghost btn-sm" onClick={() => { const d = duplicateProduct(p.id); toast(`Duplicated as draft: ${d?.name}`); }} aria-label={`Duplicate ${p.name}`}><Icon name="copy" className="w-4 h-4" /></button><button className="btn-ghost btn-sm text-terra-600" onClick={() => setConfirmDel([p.id])} aria-label={`Delete ${p.name}`}><Icon name="trash" className="w-4 h-4" /></button></div></td>
            </tr>))}</tbody>
        </table>
        {list.length === 0 && <p className="p-6 text-center text-charcoal-500">No products match these filters.</p>}
      </div>
      <div className="mt-3 flex items-center justify-between text-sm"><span>Showing {list.length ? page * PER + 1 : 0}–{Math.min(list.length, page * PER + PER)} of {list.length}</span><div className="flex gap-2"><button className="btn-outline btn-sm" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button><button className="btn-outline btn-sm" disabled={(page + 1) * PER >= list.length} onClick={() => setPage(page + 1)}>Next</button></div></div>
      <Modal open={!!confirmDel} onClose={() => setConfirmDel(null)} title="Delete products?"><p>This will remove {confirmDel?.length} product{confirmDel?.length === 1 ? '' : 's'} from the store. This cannot be undone in this demo (except by resetting the catalogue).</p><div className="mt-5 flex gap-2 justify-end"><button className="btn-ghost" onClick={() => setConfirmDel(null)}>Cancel</button><button className="btn bg-terra-600 text-white" onClick={() => { deleteProducts(confirmDel!); setSel([]); setConfirmDel(null); toast('Deleted'); }}>Delete</button></div></Modal>
      <Modal open={!!bulk} onClose={() => setBulk('')} title={bulk === 'price' ? 'Adjust price' : 'Change category'}>
        {bulk === 'price' ? <div><label className="label" htmlFor="bp">Change by percent (e.g. 10 or −15)</label><input id="bp" className="input" value={bulkVal} onChange={(e) => setBulkVal(e.target.value)} /><button className="btn-forest mt-4 w-full" onClick={() => { const pct = Number(bulkVal.replace('−', '-')); if (!pct) return; bulkUpdate(sel, (p) => ({ ...p, price: Math.max(1, Math.round(p.price * (1 + pct / 100))), variants: p.variants.map((v) => ({ ...v, price: Math.max(1, Math.round(v.price * (1 + pct / 100))) })) })); setBulk(''); setBulkVal(''); toast('Prices updated'); }}>Apply to {sel.length} products</button></div>
          : <div><label className="label" htmlFor="bc">New category</label><select id="bc" className="input" value={bulkVal} onChange={(e) => setBulkVal(e.target.value)}><option value="">Choose…</option>{CATEGORIES.map((c) => <option key={c.family + c.slug} value={`${c.family}:${c.slug}`}>{c.label} ({c.family})</option>)}</select><button className="btn-forest mt-4 w-full" onClick={() => { const [f, c] = bulkVal.split(':'); if (!c) return; bulkUpdate(sel, (p) => (p.family === f ? { ...p, category: c, subcategories: [c, ...p.subcategories.filter((s) => s !== p.category)] } : p)); setBulk(''); setBulkVal(''); toast('Category updated (products of other families were skipped)'); }}>Apply</button></div>}
      </Modal>
    </div>
  );
}

// ---------------- Product form ----------------
const blankCare = { light: '', water: '', soil: '', fertiliser: '', pruning: '', repotting: '' };
function blank(family: Family): Product {
  return { id: '', slug: '', sku: '', name: '', family, category: '', subcategories: [], shortDescription: '', description: '', price: 0, salePrice: null, stock: 10, status: 'draft', tags: [], images: [], art: { type: family === 'seed' ? 'packet' : family === 'accessory' ? 'pot' : 'pothos' }, rating: 0, reviewCount: 0, createdAt: '', isNew: true, bestSeller: false, giftable: false, variants: [],
    plant: family === 'plant' ? { botanicalName: '', light: 'bright-indirect', water: 'medium', maintenance: 2, petSafe: false, airPurifying: false, placement: 'indoor', availability: 'sale', trialDays: 7, trialDeposit: 0, spaces: [], care: { ...blankCare } } : undefined,
    accessory: family === 'accessory' ? { material: '', dimensions: '', colour: '', nature: 'neutral', usage: '', safety: '', organicAlternative: '', kind: '' } : undefined,
    seed: family === 'seed' ? { germinationDays: '', sowingSeason: '', sunlight: 'Full sun', suitability: 'both', seedsPerPacket: 0, difficulty: 'Easy', growGuide: [] } : undefined };
}
const ART_TYPES: Record<Family, string[]> = { plant: ['pothos', 'snake', 'zz', 'monstera', 'peace', 'rubber', 'fiddle', 'calathea', 'palm', 'spider', 'fern', 'succulent', 'aloe', 'jade', 'cactus', 'herb', 'flower', 'orchid', 'tree', 'bonsai', 'hanging', 'bamboo', 'lavender'], accessory: ['pot', 'saucer', 'hanger', 'bag', 'bottle', 'stones', 'tool', 'stand', 'decor', 'net', 'turf'], seed: ['packet'], bundle: ['kit'] };

function ProductForm({ id }: { id?: string }) {
  const existing = id ? getProduct(id) : undefined; const nav = useNavigate(); const { toast } = useStore();
  const [p, setP] = useState<Product>(() => existing ? structuredClone(existing) : blank('plant'));
  const [errors, setErrors] = useState<Record<string, string>>({}); const [newCat, setNewCat] = useState(''); const [url, setUrl] = useState(''); const [imgErr, setImgErr] = useState(''); const [, force] = useState(0);
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP((x) => ({ ...x, [k]: v }));
  const setPl = (patch: Partial<NonNullable<Product['plant']>>) => setP((x) => ({ ...x, plant: { ...x.plant!, ...patch } }));
  const setAc = (patch: Partial<NonNullable<Product['accessory']>>) => setP((x) => ({ ...x, accessory: { ...x.accessory!, ...patch } }));
  const setSd = (patch: Partial<NonNullable<Product['seed']>>) => setP((x) => ({ ...x, seed: { ...x.seed!, ...patch } }));
  if (id && !existing) return <Empty title="Product not found" action={<Link to="/admin/products" className="btn-forest">Back to products</Link>} />;
  const cats = [...CATEGORIES.filter((c) => c.family === p.family), ...getExtraCategories().filter((c) => c.family === p.family)];
  const imgBytes = p.images.filter((i) => i.startsWith('data:')).reduce((t, i) => t + i.length, 0);

  const addFiles = async (files: FileList | null) => {
    if (!files) return; setImgErr('');
    for (const f of [...files].slice(0, 6)) { try { const d = await fileToDataUrl(f, 900, 0.78); setP((x) => ({ ...x, images: [...x.images, d] })); } catch (e) { setImgErr((e as Error).message); } }
  };
  const move = (i: number, d: number) => setP((x) => { const im = [...x.images]; const j = i + d; if (j < 0 || j >= im.length) return x; [im[i], im[j]] = [im[j], im[i]]; return { ...x, images: im }; });
  const validate = (publish: boolean) => {
    const e: Record<string, string> = {};
    if (p.name.trim().length < 3) e.name = 'Name needs at least 3 characters.';
    if (!p.category) e.category = 'Choose a category.';
    if (!(p.price > 0)) e.price = 'Price must be above ₹0.';
    if (p.salePrice != null && !(p.salePrice > 0 && p.salePrice < p.price)) e.salePrice = 'Sale price must be lower than the price.';
    if (p.stock < 0 || !Number.isFinite(p.stock)) e.stock = 'Stock cannot be negative.';
    if (publish && p.shortDescription.trim().length < 10) e.shortDescription = 'Add a short description (10+ characters) before publishing.';
    if (p.plant && p.plant.availability !== 'sale' && (!(p.plant.trialDays > 0) || !(p.plant.trialDeposit > 0))) e.trial = 'Trial plants need trial days and a deposit.';
    if (p.accessory?.nature === 'chemical' && p.accessory.safety.trim().length < 20) e.safety = 'Chemical products must include safety text (dosage, gloves, storage, keep away from children and pets).';
    p.variants.forEach((v, i) => { if (!v.label || !(v.price > 0)) e['v' + i] = 'Each variant needs a label and a price.'; });
    setErrors(e); return !Object.keys(e).length;
  };
  const submit = (publish: boolean) => {
    if (!validate(publish)) { toast('Please fix the highlighted fields'); return; }
    const final: Product = { ...p, status: publish ? 'published' : 'draft', subcategories: [p.category, ...p.subcategories.filter((s) => s !== p.category)], tags: p.tags.filter(Boolean),
      plant: p.plant ? { ...p.plant, care: { light: p.plant.care.light || `Prefers ${p.plant.light.replace('-', ' ')} light.`, water: p.plant.care.water || 'Water when the top few centimetres of soil are dry.', soil: p.plant.care.soil || 'Well-draining potting mix.', fertiliser: p.plant.care.fertiliser || 'Feed monthly in the growing season.', pruning: p.plant.care.pruning || 'Remove yellow leaves at the base.', repotting: p.plant.care.repotting || 'Repot every 1–2 years.' } } : undefined };
    try {
      if (existing) { saveProduct(final); toast('Saved'); }
      else { const created = createProduct(final); track('admin_product_added', { product_id: created.id, family: created.family }); toast(publish ? 'Published. It is live in the shop now.' : 'Saved as draft'); nav(`/admin/edit-${created.id}`, { replace: true }); }
    } catch (err) { toast(err instanceof QuotaError ? err.message : 'Could not save. Try smaller images.'); }
  };
  const Err = ({ k }: { k: string }) => (errors[k] ? <p className="text-sm text-terra-600 mt-1">{errors[k]}</p> : null);
  const num = (v: string) => (v === '' ? 0 : Number(v.replace(/[^\d.]/g, '')));

  return (
    <div>
      <H sub={existing ? `${existing.sku} · ${existing.status}` : 'Choose the family first. The form only shows fields that matter.'} actions={existing && <Link to={productPath(existing)} className="btn-outline btn-sm">View in store</Link>}>{existing ? `Edit ${existing.name}` : 'Add product'}</H>
      <div className="grid xl:grid-cols-[1fr_300px] gap-6">
        <div className="space-y-5">
          {!existing && <section className="card p-5"><h2 className="text-2xl">1. Family</h2><div className="mt-3 grid grid-cols-3 gap-2">{(['plant', 'accessory', 'seed'] as Family[]).map((f) => <button key={f} onClick={() => setP({ ...blank(f), name: p.name, price: p.price, stock: p.stock, images: p.images })} aria-pressed={p.family === f} className={`p-4 rounded-xl border text-left capitalize ${p.family === f ? 'border-forest bg-forest-50' : 'border-cream-300 bg-white'}`}><Icon name={f === 'plant' ? 'leaf' : f === 'seed' ? 'sparkle' : 'shop'} className="w-6 h-6 text-forest" /><span className="block mt-1 font-medium">{f}</span></button>)}</div></section>}
          <section className="card p-5 grid sm:grid-cols-2 gap-4"><h2 className="text-2xl sm:col-span-2">{existing ? 'Basics' : '2. Basics'}</h2>
            <div className="sm:col-span-2"><label className="label" htmlFor="fn">Name *</label><input id="fn" className="input" value={p.name} onChange={(e) => set('name', e.target.value)} /><Err k="name" /><p className="text-xs text-charcoal-500 mt-1">URL: /shop/…/{p.category || 'category'}/{p.slug || slugify(p.name) || 'name'} · SKU {p.sku || 'auto-generated on save'}</p></div>
            <div><label className="label" htmlFor="fc">Category *</label><select id="fc" className="input" value={p.category} onChange={(e) => set('category', e.target.value)}><option value="">Choose…</option>{cats.map((c) => <option key={c.slug} value={c.slug}>{c.label}</option>)}</select><Err k="category" /></div>
            <div><label className="label" htmlFor="fnc">Or add a new category</label><div className="flex gap-2"><input id="fnc" className="input" value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="e.g. Terrariums" /><button className="btn-outline btn-sm" onClick={() => { if (newCat.trim().length < 3) return; const s = addCategory(newCat.trim(), p.family); set('category', s); setNewCat(''); force((n) => n + 1); }}>Add</button></div></div>
            {p.family === 'plant' && <div className="sm:col-span-2"><span className="label">Also list under</span><div className="flex flex-wrap gap-1.5">{cats.filter((c) => c.slug !== p.category).map((c) => <button key={c.slug} onClick={() => set('subcategories', p.subcategories.includes(c.slug) ? p.subcategories.filter((s) => s !== c.slug) : [...p.subcategories, c.slug])} aria-pressed={p.subcategories.includes(c.slug)} className={`${p.subcategories.includes(c.slug) ? 'chip-on' : 'chip-off'} text-xs`}>{c.label}</button>)}</div></div>}
            <div className="sm:col-span-2"><label className="label" htmlFor="fs">Short description</label><input id="fs" className="input" value={p.shortDescription} onChange={(e) => set('shortDescription', e.target.value)} maxLength={140} /><Err k="shortDescription" /></div>
            <div className="sm:col-span-2"><label className="label" htmlFor="fd">Long description</label><textarea id="fd" className="input min-h-[110px] py-2" value={p.description} onChange={(e) => set('description', e.target.value)} /></div>
            <div><label className="label" htmlFor="fp">Price (₹) *</label><input id="fp" inputMode="numeric" className="input" value={p.price || ''} onChange={(e) => set('price', num(e.target.value))} /><Err k="price" /></div>
            <div><label className="label" htmlFor="fsp">Sale price (₹)</label><input id="fsp" inputMode="numeric" className="input" value={p.salePrice ?? ''} onChange={(e) => set('salePrice', e.target.value ? num(e.target.value) : null)} /><Err k="salePrice" /></div>
            <div><label className="label" htmlFor="fst">Stock *</label><input id="fst" inputMode="numeric" className="input" value={p.stock} onChange={(e) => set('stock', num(e.target.value))} /><Err k="stock" /></div>
            <div><label className="label" htmlFor="ft">Tags (comma separated)</label><input id="ft" className="input" value={p.tags.join(', ')} onChange={(e) => set('tags', e.target.value.split(',').map((t) => t.trim()))} /></div>
            <div className="sm:col-span-2 flex flex-wrap gap-4 text-sm"><label className="flex items-center gap-2"><input type="checkbox" checked={p.giftable} onChange={(e) => set('giftable', e.target.checked)} />Show in Gifts</label><label className="flex items-center gap-2"><input type="checkbox" checked={p.bestSeller} onChange={(e) => set('bestSeller', e.target.checked)} />Best seller</label><label className="flex items-center gap-2"><input type="checkbox" checked={p.isNew} onChange={(e) => set('isNew', e.target.checked)} />“New” badge</label></div>
          </section>
          <section className="card p-5"><h2 className="text-2xl">Images</h2>
            <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }} className="mt-3 flex flex-col items-center gap-1 border-2 border-dashed border-sage rounded-xl p-6 text-center cursor-pointer hover:bg-sage-100/40"><Icon name="upload" className="w-8 h-8 text-forest" /><span className="font-medium">Drag and drop images, or click to choose</span><span className="text-xs text-charcoal-500">Auto-resized to 900px and compressed to WebP.</span><input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => addFiles(e.target.files)} /></label>
            <div className="mt-3 flex gap-2"><label className="sr-only" htmlFor="iu">Image URL</label><input id="iu" className="input" placeholder="…or paste an image URL (https://)" value={url} onChange={(e) => setUrl(e.target.value)} /><button className="btn-outline btn-sm" onClick={() => { if (!/^https?:\/\//.test(url)) return setImgErr('URL must start with http:// or https://'); set('images', [...p.images, url]); setUrl(''); }}>Add</button></div>
            {imgErr && <p className="text-sm text-terra-600 mt-1">{imgErr}</p>}
            {p.images.length > 0 && <ul className="mt-3 flex flex-wrap gap-3">{p.images.map((im, i) => <li key={i} className="relative w-28"><img src={im} alt={`Product image ${i + 1}`} className="w-28 h-28 object-cover rounded-xl border border-cream-300" />{i === 0 && <span className="absolute top-1 left-1 badge bg-forest text-cream">Cover</span>}<div className="flex justify-between mt-1"><button className="btn-ghost btn-sm px-1" onClick={() => move(i, -1)} aria-label="Move left"><Icon name="left" className="w-4 h-4" /></button>{i > 0 && <button className="text-xs underline" onClick={() => setP((x) => ({ ...x, images: [im, ...x.images.filter((_, j) => j !== i)] }))}>Set cover</button>}<button className="btn-ghost btn-sm px-1 text-terra-600" onClick={() => set('images', p.images.filter((_, j) => j !== i))} aria-label="Remove image"><Icon name="trash" className="w-4 h-4" /></button></div></li>)}</ul>}
            <p className="mt-3 text-xs text-charcoal-500">Uploaded images are stored as data URLs in this browser ({(imgBytes / 1024).toFixed(0)} KB for this product; total store data {(usageBytes() / 1024 / 1024).toFixed(1)} MB of about 5 MB). For a real store, connect cloud storage via <code>uploadImage()</code> in the README. No image? An illustration is used:</p>
            <div className="mt-2 flex items-center gap-2"><label className="text-sm" htmlFor="art">Illustration</label><select id="art" className="input w-auto min-h-[36px]" value={p.art.type} onChange={(e) => set('art', { ...p.art, type: e.target.value })}>{ART_TYPES[p.family].map((t) => <option key={t}>{t}</option>)}</select></div>
          </section>
          {p.plant && (
            <section className="card p-5 grid sm:grid-cols-2 gap-4"><h2 className="text-2xl sm:col-span-2">Plant details</h2>
              <div className="sm:col-span-2"><label className="label" htmlFor="pb">Botanical name</label><input id="pb" className="input italic" value={p.plant.botanicalName} onChange={(e) => setPl({ botanicalName: e.target.value })} /></div>
              <div><label className="label" htmlFor="pl">Light need</label><select id="pl" className="input" value={p.plant.light} onChange={(e) => setPl({ light: e.target.value as 'low' })}><option value="low">Low light</option><option value="bright-indirect">Bright indirect</option><option value="bright-direct">Direct sun</option></select></div>
              <div><label className="label" htmlFor="pw">Water need</label><select id="pw" className="input" value={p.plant.water} onChange={(e) => setPl({ water: e.target.value as 'low' })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div>
              <div><label className="label" htmlFor="pm">Maintenance</label><select id="pm" className="input" value={p.plant.maintenance} onChange={(e) => setPl({ maintenance: Number(e.target.value) as 1 })}><option value={1}>1 · Easy</option><option value={2}>2 · Moderate</option><option value={3}>3 · Needs attention</option></select></div>
              <div><label className="label" htmlFor="ppl">Placement</label><select id="ppl" className="input" value={p.plant.placement} onChange={(e) => setPl({ placement: e.target.value as 'indoor' })}><option value="indoor">Indoor</option><option value="outdoor">Outdoor</option></select></div>
              <div className="sm:col-span-2 flex flex-wrap gap-4 text-sm"><label className="flex items-center gap-2"><input type="checkbox" checked={p.plant.petSafe} onChange={(e) => setPl({ petSafe: e.target.checked })} />Pet-safe</label><label className="flex items-center gap-2"><input type="checkbox" checked={p.plant.airPurifying} onChange={(e) => setPl({ airPurifying: e.target.checked })} />Air-purifying</label></div>
              <p className="sm:col-span-2 text-xs text-charcoal-500">ROOTED sells natural plants only.</p>
              <fieldset className="sm:col-span-2"><legend className="label">Sell as</legend><div className="flex gap-2">{(['sale', 'trial', 'both'] as const).map((v) => <button key={v} onClick={() => setPl({ availability: v, trialDeposit: p.plant!.trialDeposit || Math.round(p.price * 0.3) })} aria-pressed={p.plant!.availability === v} className={p.plant!.availability === v ? 'chip-on' : 'chip-off'}>{v === 'sale' ? 'Sale only' : v === 'trial' ? 'Trial only' : 'Sale and trial'}</button>)}</div></fieldset>
              {p.plant.availability !== 'sale' && <><div><label className="label" htmlFor="ptd">Trial window (days)</label><input id="ptd" inputMode="numeric" className="input" value={p.plant.trialDays} onChange={(e) => setPl({ trialDays: num(e.target.value) })} /></div><div><label className="label" htmlFor="ptp">Trial deposit (₹)</label><input id="ptp" inputMode="numeric" className="input" value={p.plant.trialDeposit} onChange={(e) => setPl({ trialDeposit: num(e.target.value) })} /></div><div className="sm:col-span-2"><Err k="trial" /></div></>}
              <fieldset className="sm:col-span-2"><legend className="label">Good for spaces</legend><div className="flex flex-wrap gap-1.5">{['bedroom', 'living-room', 'balcony', 'terrace', 'office-desk', 'hostel-room', 'low-light', 'kitchen', 'garden'].map((s) => <button key={s} onClick={() => setPl({ spaces: p.plant!.spaces.includes(s) ? p.plant!.spaces.filter((x) => x !== s) : [...p.plant!.spaces, s] })} aria-pressed={p.plant!.spaces.includes(s)} className={`${p.plant!.spaces.includes(s) ? 'chip-on' : 'chip-off'} text-xs`}>{s.replace('-', ' ')}</button>)}</div></fieldset>
              <div className="sm:col-span-2"><p className="label">Care guide</p><div className="grid sm:grid-cols-2 gap-3">{(Object.keys(blankCare) as (keyof typeof blankCare)[]).map((k) => <label key={k} className="text-sm capitalize">{k}<textarea className="input min-h-[60px] py-2 mt-1" value={p.plant!.care[k]} onChange={(e) => setPl({ care: { ...p.plant!.care, [k]: e.target.value } })} placeholder="Leave blank for a sensible default" /></label>)}</div></div>
            </section>
          )}
          {p.accessory && (
            <section className="card p-5 grid sm:grid-cols-2 gap-4"><h2 className="text-2xl sm:col-span-2">Accessory details</h2>
              <div><label className="label" htmlFor="am">Material</label><input id="am" className="input" value={p.accessory.material} onChange={(e) => setAc({ material: e.target.value })} /></div>
              <div><label className="label" htmlFor="ab">Brand</label><input id="ab" className="input" value={p.brand ?? ''} onChange={(e) => set('brand', e.target.value)} /></div>
              <div><label className="label" htmlFor="ad">Dimensions</label><input id="ad" className="input" value={p.accessory.dimensions} onChange={(e) => setAc({ dimensions: e.target.value })} /></div>
              <div><label className="label" htmlFor="ac">Colour</label><input id="ac" className="input" value={p.accessory.colour} onChange={(e) => setAc({ colour: e.target.value })} /></div>
              <fieldset className="sm:col-span-2"><legend className="label">Organic or chemical</legend><div className="flex gap-2">{(['organic', 'chemical', 'neutral'] as const).map((v) => <button key={v} onClick={() => setAc({ nature: v })} aria-pressed={p.accessory!.nature === v} className={`${p.accessory!.nature === v ? 'chip-on' : 'chip-off'} capitalize`}>{v === 'neutral' ? 'Not applicable' : v}</button>)}</div>{p.accessory.nature === 'chemical' && <p className="text-sm mt-2 bg-[#FFF8E1] rounded-lg p-2">Chemical products get a “Handle with care” badge, a safety panel, and are never recommended to homes with pets or children.</p>}</fieldset>
              <div className="sm:col-span-2"><label className="label" htmlFor="au">Usage</label><textarea id="au" className="input min-h-[70px] py-2" value={p.accessory.usage} onChange={(e) => setAc({ usage: e.target.value })} /></div>
              <div className="sm:col-span-2"><label className="label" htmlFor="as">Safety text{p.accessory.nature === 'chemical' ? ' *' : ''}</label><textarea id="as" className="input min-h-[70px] py-2" value={p.accessory.safety} onChange={(e) => setAc({ safety: e.target.value })} /><Err k="safety" /></div>
              {p.accessory.nature === 'chemical' && <div className="sm:col-span-2"><label className="label" htmlFor="ao">Organic alternative</label><select id="ao" className="input" value={p.accessory.organicAlternative} onChange={(e) => setAc({ organicAlternative: e.target.value })}><option value="">Choose…</option>{getAllProducts().filter((x) => x.accessory?.nature === 'organic').map((x) => <option key={x.id} value={x.slug}>{x.name}</option>)}</select></div>}
            </section>
          )}
          {p.seed && (
            <section className="card p-5 grid sm:grid-cols-2 gap-4"><h2 className="text-2xl sm:col-span-2">Seed details</h2>
              <div><label className="label" htmlFor="sg">Germination (days)</label><input id="sg" className="input" value={p.seed.germinationDays} onChange={(e) => setSd({ germinationDays: e.target.value })} placeholder="e.g. 6–10" /></div>
              <div><label className="label" htmlFor="ss">Sowing season (India)</label><input id="ss" className="input" value={p.seed.sowingSeason} onChange={(e) => setSd({ sowingSeason: e.target.value })} placeholder="e.g. Jun–Jul, Oct–Nov" /></div>
              <div><label className="label" htmlFor="ssu">Sunlight</label><select id="ssu" className="input" value={p.seed.sunlight} onChange={(e) => setSd({ sunlight: e.target.value })}>{['Full sun', 'Partial sun', 'Bright indirect'].map((x) => <option key={x}>{x}</option>)}</select></div>
              <div><label className="label" htmlFor="sp">Seeds per packet</label><input id="sp" inputMode="numeric" className="input" value={p.seed.seedsPerPacket} onChange={(e) => setSd({ seedsPerPacket: num(e.target.value) })} /></div>
              <div><label className="label" htmlFor="sd">Difficulty</label><select id="sd" className="input" value={p.seed.difficulty} onChange={(e) => setSd({ difficulty: e.target.value as 'Easy' })}>{['Easy', 'Moderate', 'Hard'].map((x) => <option key={x}>{x}</option>)}</select></div>
              <div><label className="label" htmlFor="sui">Pot or ground</label><select id="sui" className="input" value={p.seed.suitability} onChange={(e) => setSd({ suitability: e.target.value as 'pot' })}><option value="pot">Pot</option><option value="ground">Ground</option><option value="both">Both</option></select></div>
              <div className="sm:col-span-2"><label className="label" htmlFor="sgg">Grow guide (one step per line)</label><textarea id="sgg" className="input min-h-[100px] py-2" value={p.seed.growGuide.join('\n')} onChange={(e) => setSd({ growGuide: e.target.value.split('\n') })} /></div>
            </section>
          )}
          {p.family !== 'bundle' && (
            <section className="card p-5"><div className="flex items-center justify-between"><h2 className="text-2xl">Variants</h2><button className="btn-outline btn-sm" onClick={() => set('variants', [...p.variants, { id: 'v' + (p.variants.length + 1), label: '', price: p.price, stock: p.stock } as Variant])}><Icon name="plus" className="w-4 h-4" />Add variant</button></div>
              <p className="text-sm text-charcoal-500 mt-1">Sizes or colours with their own price and stock.{p.family === 'plant' && p.variants.length === 0 && <button className="underline ml-1" onClick={() => set('variants', [{ id: 's', label: 'Small (4" pot)', price: p.price, stock: 20 }, { id: 'm', label: 'Medium (6" pot)', price: Math.round(p.price * 1.7), stock: 15 }, { id: 'l', label: 'Large (8" pot)', price: Math.round(p.price * 2.7), stock: 8 }])}>Add small / medium / large</button>}</p>
              {p.variants.map((v, i) => <div key={i} className="mt-3 grid grid-cols-[1fr_100px_80px_44px] gap-2 items-end"><label className="text-sm">Label<input className="input mt-1" value={v.label} onChange={(e) => set('variants', p.variants.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} /></label><label className="text-sm">Price<input inputMode="numeric" className="input mt-1" value={v.price} onChange={(e) => set('variants', p.variants.map((x, j) => (j === i ? { ...x, price: num(e.target.value) } : x)))} /></label><label className="text-sm">Stock<input inputMode="numeric" className="input mt-1" value={v.stock} onChange={(e) => set('variants', p.variants.map((x, j) => (j === i ? { ...x, stock: num(e.target.value) } : x)))} /></label><button className="btn-ghost btn-sm h-11" onClick={() => set('variants', p.variants.filter((_, j) => j !== i))} aria-label="Remove variant"><Icon name="trash" className="w-4 h-4" /></button><div className="col-span-4"><Err k={'v' + i} /></div></div>)}
            </section>
          )}
          <div className="flex flex-wrap gap-3 sticky bottom-0 bg-cream-200/90 backdrop-blur p-3 -mx-3 rounded-xl"><button className="btn-outline" onClick={() => submit(false)}>Save as draft</button><button className="btn-primary" onClick={() => submit(true)}>Publish</button>{existing && <button className="btn-ghost text-terra-600 ml-auto" onClick={() => { deleteProducts([existing.id]); toast('Deleted'); nav('/admin/products'); }}>Delete</button>}</div>
        </div>
        <aside className="xl:sticky xl:top-6 h-fit"><p className="label">Live preview</p><div className="max-w-[280px]"><ProductCard p={{ ...p, name: p.name || 'Product name', id: p.id || 'preview', rating: p.rating || 0 }} /></div><p className="text-xs text-charcoal-500 mt-2">Published products appear instantly in the shop, search, filters, the Space Designer and the Care Assistant.</p></aside>
      </div>
    </div>
  );
}

function Import() {
  const { toast } = useStore(); const [rows, setRows] = useState<ImportRow[] | null>(null); const [fileName, setFileName] = useState(''); const [added, setAdded] = useState<number | null>(null);
  const known = [...CATEGORIES.map((c) => c.slug), ...getExtraCategories().map((c) => c.slug)];
  const ok = rows?.filter((r) => r.product) ?? []; const bad = rows?.filter((r) => !r.product) ?? [];
  return (
    <div>
      <H sub="Add many products at once from a spreadsheet saved as CSV.">Bulk import</H>
      <div className="grid lg:grid-cols-2 gap-5">
        <section className="card p-5"><h2 className="text-2xl">1. Get the template</h2><p className="text-sm mt-1">It has every column, with one example row for each family. Required: name, family, category, price, stock.</p><button className="btn-outline btn-sm mt-3" onClick={() => saveFile('rooted-import-template.csv', CSV_TEMPLATE)}><Icon name="download" className="w-4 h-4" />Download CSV template</button>
          <details className="mt-3 text-sm"><summary className="cursor-pointer">Category codes you can use</summary><p className="mt-2 text-xs leading-6">{known.join(', ')}</p></details></section>
        <section className="card p-5"><h2 className="text-2xl">2. Upload your CSV</h2><label className="mt-3 flex flex-col items-center gap-1 border-2 border-dashed border-sage rounded-xl p-6 text-center cursor-pointer hover:bg-sage-100/40"><Icon name="upload" className="w-8 h-8 text-forest" /><span>{fileName || 'Choose a .csv file'}</span><input type="file" accept=".csv,text/csv" className="sr-only" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; setFileName(f.name); setAdded(null); setRows(validateCsv(await f.text(), known)); }} /></label>
          <button className="btn-ghost btn-sm mt-2" onClick={() => { setFileName('template-sample.csv'); setAdded(null); setRows(validateCsv(CSV_TEMPLATE + 'Broken Row,plant,,abc,5\n', known)); }}>Try with sample data</button></section>
      </div>
      {rows && (
        <section className="card p-5 mt-5">
          <h2 className="text-2xl">3. Validation report</h2>
          <p className="mt-1"><span className="badge bg-sage-100 text-forest">{ok.length} ready</span> <span className="badge bg-terra-50 text-terra-600 ml-1">{bad.length} with errors</span></p>
          {bad.length > 0 && <ul className="mt-3 text-sm space-y-1">{bad.map((r) => <li key={r.row} className="bg-terra-50 rounded-lg p-2"><b>Row {r.row}</b> ({r.name}): {r.errors.join('; ')}</li>)}</ul>}
          {ok.length > 0 && <><h3 className="mt-5 text-xl">Preview</h3><div className="overflow-x-auto"><table className="w-full text-sm mt-2 min-w-[600px]"><thead className="text-left bg-cream-200/60"><tr><th className="p-2">Row</th><th className="p-2">Name</th><th className="p-2">Family</th><th className="p-2">Category</th><th className="p-2">Price</th><th className="p-2">Stock</th><th className="p-2">Status</th></tr></thead><tbody>{ok.map((r) => <tr key={r.row} className="border-t border-cream-300"><td className="p-2">{r.row}</td><td className="p-2">{r.product!.name}</td><td className="p-2">{r.product!.family}</td><td className="p-2">{r.product!.category}</td><td className="p-2">{inr(r.product!.price)}</td><td className="p-2">{r.product!.stock}</td><td className="p-2">{r.product!.status}</td></tr>)}</tbody></table></div>
            {added == null ? <button className="btn-primary mt-4" onClick={() => { ok.forEach((r) => { const { id: _i, sku: _s, createdAt: _c, rating: _r, reviewCount: _rc, ...rest } = r.product!; const c = createProduct(rest); track('admin_product_added', { product_id: c.id, via: 'csv' }); }); setAdded(ok.length); toast(`${ok.length} products added`); }}>Confirm and add {ok.length} products</button> : <p className="mt-4 text-forest font-medium" role="status">{added} products added. <Link to="/admin/products" className="underline">View products</Link></p>}</>}
        </section>
      )}
    </div>
  );
}

function Orders() {
  const list = orders.all(); const S: OrderStatus[] = ['Placed', 'Packed', 'Shipped', 'Out for delivery', 'Delivered', 'Cancelled'];
  return <div><H sub="Update status as orders move. Customers see the tracking timeline.">Orders</H>{list.length === 0 ? <Empty title="No orders yet" /> : <div className="card overflow-x-auto"><table className="w-full text-sm min-w-[720px]"><thead className="bg-cream-200/70 text-left"><tr><th className="p-3">Order</th><th className="p-3">Customer</th><th className="p-3">Items</th><th className="p-3">Total</th><th className="p-3">Payment</th><th className="p-3">Status</th></tr></thead><tbody className="divide-y divide-cream-300">{list.map((o) => <tr key={o.id}><td className="p-3"><Link className="underline" to={`/order/${o.id}`}>{o.id}</Link><span className="block text-xs text-charcoal-500">{new Date(o.createdAt).toLocaleDateString('en-IN')}</span></td><td className="p-3">{o.address.name}<span className="block text-xs text-charcoal-500">{o.address.city} {o.address.pincode}</span></td><td className="p-3">{o.lines.map((l) => `${l.qty}× ${l.name}${l.mode === 'trial' ? ' (trial)' : ''}`).join(', ')}</td><td className="p-3">{inr(o.total)}</td><td className="p-3">{o.payment}</td><td className="p-3"><select aria-label={`Status of ${o.id}`} className="input min-h-[36px] w-auto" value={o.status} onChange={(e) => orders.update(o.id, { status: e.target.value as OrderStatus })}>{S.map((s) => <option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table></div>}</div>;
}
function Trials() {
  const list = trials.all(); const S: TrialStatus[] = ['Requested', 'Delivered', 'Kept', 'Return requested', 'Returned'];
  const elig = getAllProducts({ includeDrafts: true }).filter((p) => p.plant && p.plant.availability !== 'sale');
  return <div><H sub={`${elig.length} plants are trial-eligible. Edit a plant to change its trial window or deposit.`}>Trial requests</H>{list.length === 0 ? <Empty title="No trial requests yet" text="Requests appear here when customers check out with a trial plant." /> : <div className="card overflow-x-auto"><table className="w-full text-sm min-w-[720px]"><thead className="bg-cream-200/70 text-left"><tr><th className="p-3">Trial</th><th className="p-3">Plant</th><th className="p-3">Customer</th><th className="p-3">Deposit / price</th><th className="p-3">Window</th><th className="p-3">Status</th></tr></thead><tbody className="divide-y divide-cream-300">{list.map((t) => <tr key={t.id}><td className="p-3">{t.id}<span className="block text-xs text-charcoal-500">{new Date(t.createdAt).toLocaleDateString('en-IN')}</span></td><td className="p-3">{t.productName}</td><td className="p-3">{t.address.name}<span className="block text-xs text-charcoal-500">{t.email}</span></td><td className="p-3">{inr(t.deposit)} / {inr(t.price)}</td><td className="p-3">{t.trialDays} days{t.pickupSlot && <span className="block text-xs">Pickup: {t.pickupSlot}</span>}</td><td className="p-3"><select aria-label={`Status of ${t.id}`} className="input min-h-[36px] w-auto" value={t.status} onChange={(e) => trials.update(t.id, { status: e.target.value as TrialStatus, ...(e.target.value === 'Delivered' && !t.deliveredAt ? { deliveredAt: new Date().toISOString() } : {}) })}>{S.map((s) => <option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table></div>}
    <h2 className="text-2xl mt-8">Trial-eligible plants</h2><ul className="mt-3 grid sm:grid-cols-2 lg:grid-cols-3 gap-2 text-sm">{elig.map((p) => <li key={p.id} className="card p-3 flex justify-between gap-2"><span>{p.name}<span className="block text-xs text-charcoal-500">{p.plant!.trialDays} days · deposit {inr(p.plant!.trialDeposit)}</span></span><Link to={`/admin/edit-${p.id}`} className="underline">Edit</Link></li>)}</ul></div>;
}
function Bookings() {
  const list = bookings.all(); const S: BookingStatus[] = ['Confirmed', 'Assigned', 'Completed', 'Cancelled'];
  return <div><H>Gardener bookings</H>{list.length === 0 ? <Empty title="No bookings yet" /> : <div className="card overflow-x-auto"><table className="w-full text-sm min-w-[760px]"><thead className="bg-cream-200/70 text-left"><tr><th className="p-3">Booking</th><th className="p-3">Service</th><th className="p-3">When</th><th className="p-3">Address</th><th className="p-3">Gardener</th><th className="p-3">Status</th></tr></thead><tbody className="divide-y divide-cream-300">{list.map((b) => <tr key={b.id}><td className="p-3">{b.id}<span className="block text-xs">{inr(b.estimate)} · {b.payment === 'paid' ? 'paid' : 'pay after'}</span></td><td className="p-3">{b.service}<span className="block text-xs text-charcoal-500">{b.areaType}, {b.size}</span>{b.note && <span className="block text-xs italic">“{b.note}”</span>}</td><td className="p-3">{b.date}<span className="block text-xs">{b.slot}</span></td><td className="p-3">{b.address.name}<span className="block text-xs">{b.address.city} {b.address.pincode}</span></td><td className="p-3"><select aria-label="Assign gardener" className="input min-h-[36px] w-auto" value={b.gardenerId} onChange={(e) => bookings.update(b.id, { gardenerId: e.target.value, status: b.status === 'Confirmed' ? 'Assigned' : b.status })}>{GARDENERS.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.city})</option>)}</select></td><td className="p-3"><select aria-label="Status" className="input min-h-[36px] w-auto" value={b.status} onChange={(e) => bookings.update(b.id, { status: e.target.value as BookingStatus })}>{S.map((s) => <option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table></div>}</div>;
}
function Customers() {
  const list = users.all(); const os = orders.all();
  return <div><H>Customers</H><div className="card overflow-x-auto"><table className="w-full text-sm min-w-[560px]"><thead className="bg-cream-200/70 text-left"><tr><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Joined</th><th className="p-3">Orders</th><th className="p-3">Spent</th></tr></thead><tbody className="divide-y divide-cream-300">{list.map((u) => { const mine = os.filter((o) => o.email === u.email); return <tr key={u.id}><td className="p-3">{u.name}</td><td className="p-3">{u.email}</td><td className="p-3">{new Date(u.createdAt).toLocaleDateString('en-IN')}</td><td className="p-3">{mine.length}</td><td className="p-3">{inr(mine.reduce((t, o) => t + o.total, 0))}</td></tr>; })}</tbody></table></div><p className="text-xs text-charcoal-500 mt-2">Sample customers plus anyone who signed up in this browser.</p></div>;
}
function Reviews() {
  const [f, setF] = useState<'pending' | 'approved' | 'rejected'>('pending'); const list = reviews.all().filter((r) => r.status === f);
  return <div><H sub="New reviews wait here until approved.">Reviews</H><div className="flex gap-2 mb-4">{(['pending', 'approved', 'rejected'] as const).map((s) => <button key={s} onClick={() => setF(s)} aria-pressed={f === s} className={`${f === s ? 'chip-on' : 'chip-off'} capitalize`}>{s} ({reviews.all().filter((r) => r.status === s).length})</button>)}</div>
    {list.length === 0 ? <Empty title={`No ${f} reviews`} /> : <ul className="space-y-3">{list.slice(0, 40).map((r) => <li key={r.id} className="card p-4"><div className="flex flex-wrap justify-between gap-2"><p><b>{r.title}</b> · {'★'.repeat(r.rating)} <span className="text-sm text-charcoal-500">by {r.author} on {getProduct(r.productId)?.name}</span></p><div className="flex gap-2">{r.status !== 'approved' && <button className="btn-forest btn-sm" onClick={() => reviews.update(r.id, { status: 'approved' })}>Approve</button>}{r.status !== 'rejected' && <button className="btn-outline btn-sm" onClick={() => reviews.update(r.id, { status: 'rejected' })}>Reject</button>}</div></div><p className="text-sm mt-1">{r.body}</p>{r.photos.length > 0 && <div className="flex gap-2 mt-2">{r.photos.map((ph, i) => <img key={i} src={ph} alt="Review" className="w-16 h-16 rounded object-cover" />)}</div>}</li>)}</ul>}</div>;
}
function Coupons() {
  const list = coupons.all(); const [c, setC] = useState<Coupon>({ code: '', type: 'percent', value: 10, minOrder: 0, active: true, description: '' }); const [err, setErr] = useState('');
  return <div><H>Coupons</H><div className="grid lg:grid-cols-[1fr_340px] gap-5"><div className="card overflow-x-auto"><table className="w-full text-sm min-w-[520px]"><thead className="bg-cream-200/70 text-left"><tr><th className="p-3">Code</th><th className="p-3">Discount</th><th className="p-3">Min order</th><th className="p-3">Description</th><th className="p-3">Active</th></tr></thead><tbody className="divide-y divide-cream-300">{list.map((x) => <tr key={x.code}><td className="p-3 font-mono">{x.code}</td><td className="p-3">{x.type === 'percent' ? `${x.value}%` : inr(x.value)}</td><td className="p-3">{x.minOrder ? inr(x.minOrder) : '—'}</td><td className="p-3">{x.description}</td><td className="p-3"><button className={x.active ? 'chip-on' : 'chip-off'} onClick={() => coupons.set(list.map((y) => (y.code === x.code ? { ...y, active: !y.active } : y)))} aria-pressed={x.active}>{x.active ? 'Active' : 'Disabled'}</button></td></tr>)}</tbody></table></div>
    <form className="card p-5 space-y-3 h-fit" onSubmit={(e) => { e.preventDefault(); const code = c.code.trim().toUpperCase(); if (!/^[A-Z0-9]{4,15}$/.test(code)) return setErr('Use 4–15 letters or numbers.'); if (list.some((x) => x.code === code)) return setErr('That code already exists.'); if (!(c.value > 0) || (c.type === 'percent' && c.value > 90)) return setErr('Enter a sensible discount.'); coupons.set([...list, { ...c, code, description: c.description || (c.type === 'percent' ? `${c.value}% off` : `₹${c.value} off`) }]); setC({ ...c, code: '', description: '' }); setErr(''); }}>
      <h2 className="text-2xl">Create coupon</h2><div><label className="label" htmlFor="cc">Code</label><input id="cc" className="input uppercase" value={c.code} onChange={(e) => setC({ ...c, code: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-2"><div><label className="label" htmlFor="ctp">Type</label><select id="ctp" className="input" value={c.type} onChange={(e) => setC({ ...c, type: e.target.value as 'flat' })}><option value="percent">Percent</option><option value="flat">Flat ₹</option></select></div><div><label className="label" htmlFor="cv">Value</label><input id="cv" inputMode="numeric" className="input" value={c.value} onChange={(e) => setC({ ...c, value: Number(e.target.value) || 0 })} /></div></div>
      <div><label className="label" htmlFor="cmo">Minimum order (₹)</label><input id="cmo" inputMode="numeric" className="input" value={c.minOrder} onChange={(e) => setC({ ...c, minOrder: Number(e.target.value) || 0 })} /></div>
      <div><label className="label" htmlFor="cde">Description</label><input id="cde" className="input" value={c.description} onChange={(e) => setC({ ...c, description: e.target.value })} /></div>{err && <p className="text-sm text-terra-600">{err}</p>}<button className="btn-forest w-full">Create</button></form></div></div>;
}
function Blog() {
  const list = articles.all(); const [edit, setEdit] = useState<Article | null>(null); const { toast } = useStore();
  const empty: Article = { slug: '', title: '', category: BLOG_CATEGORIES[0], excerpt: '', author: 'ROOTED team', date: new Date().toISOString().slice(0, 10), readMins: 4, art: { type: 'monstera' }, sections: [{ heading: '', paragraphs: [''] }], relatedProducts: [], status: 'draft' };
  const save = (a: Article, publish: boolean) => { if (a.title.trim().length < 5) return toast('Add a title'); const slug = a.slug || slugify(a.title); const next = { ...a, slug, status: publish ? 'published' as const : 'draft' as const, readMins: Math.max(2, Math.round(a.sections.flatMap((s) => s.paragraphs).join(' ').split(/\s+/).length / 200)) }; articles.set(list.some((x) => x.slug === slug) ? list.map((x) => (x.slug === slug ? next : x)) : [next, ...list]); setEdit(null); toast(publish ? 'Article published' : 'Draft saved'); };
  return <div><H actions={<button className="btn-primary btn-sm" onClick={() => setEdit(empty)}><Icon name="plus" className="w-4 h-4" />New article</button>}>Blog posts</H>
    <ul className="space-y-2">{list.map((a) => <li key={a.slug} className="card p-4 flex flex-wrap items-center justify-between gap-2"><span><b>{a.title}</b><span className="block text-xs text-charcoal-500">{a.category} · {a.author} · {a.date}</span></span><span className="flex items-center gap-2"><Badge s={a.status ?? 'published'} /><button className="btn-ghost btn-sm" onClick={() => setEdit(structuredClone(a))}>Edit</button><Link className="btn-ghost btn-sm" to={`/blog/${a.slug}`}>View</Link></span></li>)}</ul>
    <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?.slug ? 'Edit article' : 'New article'} wide>{edit && <div className="space-y-3">
      <div><label className="label" htmlFor="bt">Title</label><input id="bt" className="input" value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></div>
      <div className="grid sm:grid-cols-2 gap-3"><div><label className="label" htmlFor="bcat">Category</label><select id="bcat" className="input" value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value })}>{BLOG_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div><div><label className="label" htmlFor="bau">Author</label><input id="bau" className="input" value={edit.author} onChange={(e) => setEdit({ ...edit, author: e.target.value })} /></div></div>
      <div><label className="label" htmlFor="bex">Excerpt</label><input id="bex" className="input" value={edit.excerpt} onChange={(e) => setEdit({ ...edit, excerpt: e.target.value })} /></div>
      {edit.sections.map((s, i) => <div key={i} className="rounded-xl border border-cream-300 p-3"><label className="label" htmlFor={`sh${i}`}>Section heading</label><input id={`sh${i}`} className="input" value={s.heading} onChange={(e) => setEdit({ ...edit, sections: edit.sections.map((x, j) => (j === i ? { ...x, heading: e.target.value } : x)) })} /><label className="label mt-2" htmlFor={`sb${i}`}>Text (blank line between paragraphs)</label><textarea id={`sb${i}`} className="input min-h-[120px] py-2" value={s.paragraphs.join('\n\n')} onChange={(e) => setEdit({ ...edit, sections: edit.sections.map((x, j) => (j === i ? { ...x, paragraphs: e.target.value.split(/\n\s*\n/) } : x)) })} /></div>)}
      <button className="btn-ghost btn-sm" onClick={() => setEdit({ ...edit, sections: [...edit.sections, { heading: '', paragraphs: [''] }] })}><Icon name="plus" className="w-4 h-4" />Add section</button>
      <div className="flex gap-2 justify-end"><button className="btn-outline" onClick={() => save(edit, false)}>Save draft</button><button className="btn-primary" onClick={() => save(edit, true)}>Publish</button></div></div>}</Modal></div>;
}
function Guide() {
  return <div className="max-w-3xl"><H>How to add products</H><div className="prose-r card p-6">
    <h2>Add one product</h2><ol className="list-decimal pl-6 space-y-2 mb-4"><li>Go to <Link className="underline" to="/admin/add">Add product</Link> and pick the family: Plant, Accessory or Seed. The form changes to show only the fields you need.</li><li>Fill in the name, category, price and stock. The SKU and web address are created for you.</li><li>Drag in photos (they are resized and compressed automatically), or paste an image link. The first photo is the cover; use the arrows to reorder.</li><li>For plants: set light, water, care level and pet safety, and choose Sale, Trial or both. Trial plants need a trial window and deposit.</li><li>For chemicals: choose “chemical” and write the safety text. The store adds the warning badge and keeps them away from homes with pets or children.</li><li>Add size variants if needed, check the live preview, then <b>Save as draft</b> or <b>Publish</b>.</li></ol>
    <h2>Add many products</h2><p>Use <Link className="underline" to="/admin/import">Bulk import</Link>. Download the template, fill it in Excel or Google Sheets, export as CSV and upload. You will see which rows are ready and which have errors before anything is added.</p>
    <h2>Where products appear</h2><p>Published products show up at once in the shop, search, filters, the Space Designer’s recommendations and the Care Assistant’s suggestions, because every part of the store reads from the same product service.</p>
    <h2>Good to know</h2><ul><li>Images are stored in this browser (about 5 MB in total). Keep photos small, or use image links.</li><li>Low-stock items (under 8) show on the dashboard.</li><li>Deleting cannot be undone in this demo.</li></ul></div></div>;
}
